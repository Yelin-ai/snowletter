import json,pathlib,shutil
P=pathlib.Path
assets={}
for f in [P('dist/index.html'),*P('dist/assets').glob('*')]:
    assets['/'+str(f.relative_to('dist'))]=[{'.js':'text/javascript','.css':'text/css','.html':'text/html'}[f.suffix],f.read_text()]
P('dist/server').mkdir(exist_ok=True)
P('dist/server/index.js').write_text('const assets='+json.dumps(assets,ensure_ascii=False)+';\n'+P('worker.mjs').read_text())
import base64
with P('dist/server/index.js').open('a') as f:
    f.write('\nconst poster="'+base64.b64encode(P('poster.jpg').read_bytes()).decode()+'";')
