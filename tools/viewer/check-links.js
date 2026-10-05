// Spec-Documents のリンク検証
//
//   node check-links.js [ドキュメントのルート]
//
// 階層が2段になり相対パス（../ ../../）が増えたため、リンク切れを機械で潰すためのスクリプト。
// 依存パッケージなし。終了コードは、リンク切れが1件でもあれば 1。

const fs = require('fs');
const path = require('path');

const DOCS = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));

function walk(dir, base) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const rel = base ? base + '/' + e.name : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else if (e.name.toLowerCase().endsWith('.md')) out.push(rel);
  }
  return out;
}

function resolveRel(fromPath, href) {
  const base = fromPath.split('/').slice(0, -1);
  for (const seg of href.split('/')) {
    if (seg === '.' || seg === '') continue;
    if (seg === '..') base.pop();
    else base.push(seg);
  }
  return base.join('/');
}

const files = walk(DOCS, '');
const exists = new Set(files);

const broken = [];
const orphans = new Set(files);
let total = 0;

for (const f of files) {
  const text = fs.readFileSync(path.join(DOCS, f), 'utf8');

  // 内部の .md リンク
  for (const m of text.matchAll(/\[([^\]]*)\]\(([^)\s]+\.md)(?:#[^)]*)?\)/g)) {
    total++;
    const target = resolveRel(f, m[2]);
    if (exists.has(target)) orphans.delete(target);
    else broken.push({ from: f, label: m[1], href: m[2], resolved: target });
  }

  // 「## 関連ページ」が先頭の章になっているか
  const firstH2 = (text.match(/^## (.+)$/m) || [])[1];
  if (firstH2 && firstH2.trim() !== '関連ページ') {
    broken.push({ from: f, label: '(最初の章が「関連ページ」ではない)', href: firstH2.trim(), resolved: '-' });
  }
}

// ルートの README はどこからも参照されなくてよい
orphans.delete('README.md');

console.log('ドキュメント : ' + DOCS);
console.log('ファイル数   : ' + files.length);
console.log('内部リンク   : ' + total + ' 件');
console.log('リンク切れ   : ' + broken.length + ' 件');

if (broken.length) {
  console.log('');
  for (const b of broken) {
    console.log('  NG ' + b.from);
    console.log('       [' + b.label + '](' + b.href + ')  ->  ' + b.resolved);
  }
}

if (orphans.size) {
  console.log('');
  console.log('どこからもリンクされていないファイル (' + orphans.size + ' 件):');
  for (const o of orphans) console.log('  - ' + o);
}

if (!broken.length && !orphans.size) console.log('\n  問題なし');

process.exit(broken.length ? 1 : 0);
