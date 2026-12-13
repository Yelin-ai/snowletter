function check(value) {
  if (!value) throw Error();
}
const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
let ready;
async function share(db, input) {
  ready ??= db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS letters(id TEXT PRIMARY KEY, owner TEXT, body TEXT, live INTEGER DEFAULT 0, date TEXT DEFAULT CURRENT_TIMESTAMP)'),
    db.prepare('CREATE TABLE IF NOT EXISTS pictures(letter TEXT REFERENCES letters(id) ON DELETE CASCADE, name TEXT, url TEXT, PRIMARY KEY(letter,name))'),
    db.prepare('CREATE INDEX IF NOT EXISTS by_owner ON letters(owner)')
  ]).catch(e=>{ready=null;throw e});
  await ready;
  const {action,shareId:id,manifest:m,fileId,dataUrl:url,browserKey,browserId}=input;
  const sql=(q,...args)=>db.prepare(q).bind(...args);
  if(action!=='list') check(/^[0-9a-f-]{36}$/.test(id));
  if(action==='read'){
    const {body}=await sql('SELECT body FROM letters WHERE id=? AND live=1',id).first();
    const tree=JSON.parse(body);
    const images=new Map((await sql('SELECT name,url FROM pictures WHERE letter=?',id).all()).results.map(p=>[p.name,p.url]));
    tree.photos=tree.photos.map(({fileId},i)=>({id:String(i),url:images.get(fileId)}));
    return {snapshot:tree};
  }
  check(/^[0-9a-f]{64}$/.test(browserKey) && /^[0-9a-f-]{36}$/.test(browserId));
  const owner=await digest(new TextEncoder().encode(browserId+browserKey));
  if(action==='list'){
    const {results}=await sql('SELECT * FROM letters WHERE owner=? ORDER BY date DESC',owner).all();
    return {shares:results.map(row=>{
      const {greeting,themeId,photos}=JSON.parse(row.body);
      return {shareId:row.id,greeting,themeId,photoCount:photos.length,kind:row.live?'published':'draft',updatedAt:row.date+'Z'};
    })};
  }
  if(action==='revoke'){
    check((await sql('DELETE FROM letters WHERE id=? AND owner=?',id,owner).run()).meta.changes);
    return {};
  }
  if(action==='begin'){
    check(JSON.stringify(m).length<16000 && typeof m.greeting==='string' && Array.isArray(m.blessing.lines)
      && m.blessing.lines.every(line=>typeof line==='string') && ['classicEmerald','pinkGold','auroraIce','violetNebula'].includes(m.themeId));
    check(Array.isArray(m.photos)&&m.photos.length<=25&&Array.isArray(m.files)&&m.files.length<=25);
    check(m.files.every(f=>/^photo-\d{1,2}$/.test(f.fileId)));
    await sql('INSERT OR IGNORE INTO letters(id,owner,body) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM letters WHERE owner=?)<30',id,owner,JSON.stringify(m),owner).run();
  }
  const {body}=await sql('SELECT body FROM letters WHERE id=? AND owner=?',id,owner).first();
  const tree=JSON.parse(body);
  if(action==='upload'){
    check(url.startsWith('data:image/jpeg;base64,/9j/') && url.length<=410000);
    const hash=await digest(Uint8Array.from(atob(url.slice(23)), c=>c.charCodeAt(0)));
    check(tree.files.some(f=>f.fileId===fileId&&f.sha256===hash));
    await sql('INSERT OR IGNORE INTO pictures VALUES(?,?,?)',id,fileId,url).run();
    return {};
  }
  const uploadedIds=(await sql('SELECT name FROM pictures WHERE letter=?',id).all()).results.map(r=>r.name);
  if(action==='begin'){check(body===JSON.stringify(m));return {uploadedIds}}
  check(action==='finish' && tree.photos.every(p=>uploadedIds.includes(p.fileId)));
  await sql('UPDATE letters SET live=1 WHERE id=?',id).run();
  return {shareId:id};
}

export default {async fetch(request,env){
  const path=new URL(request.url).pathname;
  // Render the letter before WebGL starts, including for previously printed codes.
  const key = new URL(request.url).searchParams.get('s');
  if (path === '/' && key && /^[0-9a-f-]{36}$/.test(key)) {
    const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
    try {
      const row = await env.DB.prepare('SELECT body FROM letters WHERE id=? AND live=1').bind(key).first();
      if (!row) return new Response('<meta name="viewport" content="width=device-width"><p>这封信已撤销或链接不完整，请联系发送者重新生成海报。</p><a href="/">打开冬夜来信</a>',{status:404,headers});
      const tree = JSON.parse(row.body);
      const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
      const text = [tree.greeting,tree.blessing.to,...tree.blessing.lines,tree.blessing.sender].filter(Boolean).map(escape).join('<br>');
      const preview = '<section id="letter-first" style="position:fixed;inset:0;z-index:99999;background:radial-gradient(ellipse at top,#144448,#061029 75%);color:#ffe8bc;text-align:center;font:18px/2 serif;overflow:auto;padding:16vh 6vw;box-sizing:border-box">✧ 冬 夜 来 信 ✧<p>'+text+'</p><small>若动画没有出现，请在系统浏览器中打开</small></section>';
      const snapshot = tree.photos.length ? '' : '<script type="application/json" id="letter-data">'+JSON.stringify(tree).replaceAll('<','\\u003c')+'</script>';
      return new Response(assets['/index.html'][1].replace('</body>',()=>preview+snapshot+'</body>'),{headers});
    } catch { /* let the existing browser API retry */ }
  }
  if(path==='/poster.jpg')return new Response(Uint8Array.from(atob(poster),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg'}});
  if(path==='/api/share'){
    try {
      check(request.method==='POST' && request.headers.get('content-type')==='application/json' && Number(request.headers.get('content-length'))<=450000);
      const data=await share(env.DB,await request.json());
      return Response.json(data,{headers:{'Cache-Control':'no-store'}});
    } catch {return Response.json({error:'来信已撤销、数据无效或空间已满，请检查管理分享。'},{status:400})}
  }
  const file=assets[path==='/'?'/index.html':path];
  if(!Array.isArray(file))return new Response('Not found',{status:404});
  return new Response(file[1],{headers:{'Content-Type':file[0]+'; charset=utf-8','Cache-Control':path.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache'}});
}};
