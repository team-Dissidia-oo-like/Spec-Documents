// Spec-Documents ローカル閲覧サーバー
//
//   node server.js [ドキュメントのルート] [--port 4173]
//
// 依存パッケージなし（Node標準モジュールのみ）。npm install は不要。
// .md を正として、閲覧用のHTMLはブラウザ側で組み立てる。ビルド工程は無い。

const http = require('http');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const portFlag = args.indexOf('--port');
const PORT = portFlag !== -1 ? Number(args[portFlag + 1]) : Number(process.env.PORT) || 4173;
const positional = args.filter((a, i) => !a.startsWith('--') && i !== portFlag + 1);

// 既定はリポジトリルート。Spec-Documents本体を見るときは引数で渡す。
const DOCS = path.resolve(positional[0] || path.join(__dirname, '..', '..'));
const VIEWER = path.join(__dirname, 'index.html');

// ディレクトリの表示順。ここに無いものは後ろにアルファベット順で並ぶ。
const GROUP_ORDER = ['', 'システム', 'ゲームデータ', '設計判断', '機能', 'クラス設計'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

function walk(dir, base) {
  const out = [];
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const rel = base ? base + '/' + e.name : e.name;
    if (e.isDirectory()) {
      out.push(...walk(path.join(dir, e.name), rel));
    } else if (e.name.toLowerCase().endsWith('.md')) {
      let lines = 0;
      try {
        lines = fs.readFileSync(path.join(dir, e.name), 'utf8').split('\n').length;
      } catch {}
      out.push({ path: rel, name: e.name.replace(/\.md$/i, ''), lines });
    }
  }
  return out;
}

function buildIndex() {
  const files = walk(DOCS, '');
  const groups = new Map();
  for (const f of files) {
    const slash = f.path.lastIndexOf('/');
    const group = slash === -1 ? '' : f.path.slice(0, slash);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(f);
  }
  // 「システム」と「システム/敵ギミック」のような入れ子を、親の直後に並べる。
  // 第1階層で GROUP_ORDER の順に並べ、同じ親の中はパスの辞書順。
  const rank = (g) => {
    const top = g.split('/')[0];
    const i = GROUP_ORDER.indexOf(top);
    return i === -1 ? GROUP_ORDER.length : i;
  };
  return {
    root: DOCS,
    groups: [...groups.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0], 'ja'))
      .map(([group, items]) => {
        const parts = group === '' ? [] : group.split('/');
        return {
          group,
          label: group === '' ? 'ルート' : parts[parts.length - 1],
          // 第1階層なら 0、その配下なら 1 以上。レール側のインデントに使う
          depth: parts.length > 1 ? parts.length - 1 : 0,
          parent: parts.length > 1 ? parts.slice(0, -1).join('/') : null,
          files: items.sort((a, b) => {
            // 土台（README）は常に先頭
            if (a.name === 'README') return -1;
            if (b.name === 'README') return 1;
            return a.name.localeCompare(b.name, 'ja');
          }),
        };
      }),
  };
}

// DOCS の外へ出る相対パスを弾く
function resolveInside(root, rel) {
  const target = path.resolve(root, rel);
  const prefix = root.endsWith(path.sep) ? root : root + path.sep;
  return target === root || target.startsWith(prefix) ? target : null;
}

function send(res, code, body, type) {
  res.writeHead(code, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store', // 保存したらリロードで即反映させる
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return send(res, 400, '400 Bad Request');
  }

  if (pathname === '/' || pathname === '/index.html') {
    return fs.readFile(VIEWER, (err, buf) =>
      err ? send(res, 500, 'index.html が読めません: ' + err.message) : send(res, 200, buf, MIME['.html'])
    );
  }

  if (pathname === '/api/index') {
    try {
      return send(res, 200, JSON.stringify(buildIndex()), MIME['.json']);
    } catch (err) {
      return send(res, 500, JSON.stringify({ error: String(err) }), MIME['.json']);
    }
  }

  if (pathname.startsWith('/docs/')) {
    const target = resolveInside(DOCS, pathname.slice('/docs/'.length));
    if (!target) return send(res, 403, '403 Forbidden');
    return fs.readFile(target, (err, buf) =>
      err
        ? send(res, 404, '404 Not Found')
        : send(res, 200, buf, MIME[path.extname(target).toLowerCase()] || 'application/octet-stream')
    );
  }

  send(res, 404, '404 Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  const index = buildIndex();
  const count = index.groups.reduce((n, g) => n + g.files.length, 0);
  console.log('Spec-Documents viewer');
  console.log('  ドキュメント : ' + DOCS);
  console.log('  ファイル数   : ' + count + ' 件');
  console.log('  URL          : http://localhost:' + PORT + '/');
  console.log('');
  console.log('  .md を保存したらブラウザをリロードすれば反映されます。Ctrl+C で終了。');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('ポート ' + PORT + ' は使用中です。--port 4174 のように別のポートを指定してください。');
  } else {
    console.error(err.message);
  }
  process.exit(1);
});
