"""Build the directly-openable HTML. No build step is needed to use index.html."""
from pathlib import Path
from base64 import b64encode
from hashlib import sha256
import re
import subprocess

ROOT = Path(__file__).resolve().parent
css = (ROOT / 'styles.css').read_text()
jsx = (ROOT / 'quick-order.jsx').read_text() + '\n' + (ROOT / 'app.jsx').read_text()
ui = (ROOT / 'meta-ui.jsx').read_text()
scripts = ['react.js', 'react-dom.js', 'babel.js', 'qrcode.js', 'jsQR.js', 'jsbarcode.js', 'jspdf.js']
tags = '\n'.join(f'<script src="assets/vendor/{p}"></script>' for p in scripts)
(ROOT / 'screen.html').write_text(f'''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#F7F8FA"><title>Meta POS · 电子发票</title><link rel="icon" href="data:,"><style>{css}</style></head><body><div id="root"></div>
{tags}
<script src="assets/vendor/font-data.js"></script><script src="core.js"></script>
<script>
function reportRoute() {{
  if (window.parent !== window) window.parent.postMessage({{type:'p3-route', hash:location.hash}},location.origin==='null'?'*':location.origin);
}}
window.addEventListener('hashchange',reportRoute);
window.addEventListener('load',reportRoute);
</script>
<script type="text/babel">{ui}</script><script type="text/babel">{jsx}</script></body></html>''')

font_path = ROOT / 'assets/vendor/invoice-cjk.ttf'
font_script = ROOT / 'assets/vendor/font-data.js'
if font_path.exists():
    font_script.write_text('window.INVOICE_FONT="' + b64encode(font_path.read_bytes()).decode() + '";')
print(ROOT / 'screen.html')

# Compile the same app for the framed pages. A normal script also runs from file://.

compiler = """
const fs = require('node:fs');
const babel = require('./assets/vendor/babel.js');
const source = fs.readFileSync(0, 'utf8');
const code = babel.transform(source, {presets:['react'], comments:false}).code;
process.stdout.write('(function(){\\n' + code + '\\n})();\\n');
"""
bundle = subprocess.run(['node','-e',compiler], cwd=ROOT, input=ui+'\n'+jsx,
                        capture_output=True, text=True, check=True)
(ROOT / 'p3-runtime.js').write_text(bundle.stdout)

# Keep cached styles and the rendered keypad in sync on both preview pages.
for page in ('index.html', 'review.html', 'screen.html'):
    path = ROOT / page
    markup = path.read_text()
    for asset in ('styles.css', 'p3-runtime.js','core.js'):
        version = sha256((ROOT / asset).read_bytes()).hexdigest()[:12]
        markup = re.sub(r"([\"'])"  + re.escape(asset) + r'(?:\?v=[a-z0-9]+)?\1',
                        lambda m: m[1] + asset + '?v=' + version + m[1], markup)
    path.write_text(markup)
