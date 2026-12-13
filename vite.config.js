import { defineConfig } from 'vite';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';

// 用本地 SQLite 模拟上线版本的 D1 接口，测试数据不会上传到正式站点。
function localLetters(server) {
  const db = new DatabaseSync('.letters.sqlite');
  db.exec('PRAGMA foreign_keys = ON');
  const DB = {
    batch: async statements => { for (const statement of statements) statement.run(); },
    prepare(query) {
      const stmt = () => db.prepare(query);
      let params = [];
      return {
        bind(...args) { params = args; return this; },
        run: () => ({ meta: stmt().run(...params) }),
        first: () => stmt().get(...params),
        all: () => ({ results: stmt().all(...params) })
      };
    }
  };
  server.middlewares.use('/api/share', async (req, res) => {
    const request = new Request('http://localhost/api/share', {
      method: req.method, headers: req.headers,
      body: req.method === 'POST' ? req : undefined, duplex:'half'
    });
    const answer = await worker.fetch(request, { DB });
    res.writeHead(answer.status, Object.fromEntries(answer.headers));
    res.end(await answer.text());
  });
}
export default defineConfig({
  base:'./',
  define: {'import.meta.env.VITE_HOSTED': 'true'},
  server:{host:'127.0.0.1',port:5173,open:true},
  plugins:[{name:'local-letters',configureServer:localLetters,configurePreviewServer:localLetters}]
});
