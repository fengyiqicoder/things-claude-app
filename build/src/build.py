"""Assemble Things AI Alt from these sources into OUT (default: apps/alt-things/index.html).
Usage: python3 build.py [OUT]"""
import pathlib, subprocess, sys, tempfile
SRC = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path("$STORE_REPO")
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / "apps/alt-things/index.html"
js = "\n".join((SRC / f).read_text() for f in sorted(p.name for p in SRC.glob("0*.js")))
# English source + i18n through the json: every T("en","zh") pair becomes T("en") in the shipped file and the
# pair goes into data/i18n/alt-things.json (dict). A key that has two different Chinese texts stays inline.
import re, json
PAIR = re.compile(r'T\("((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)"\)')
dec = lambda x: json.loads('"' + x + '"')
seen = {}
for en, zh in PAIR.findall(js):
    seen.setdefault(dec(en).strip(), set()).add(dec(zh).strip())
conflict = {k for k, v in seen.items() if len(v) > 1}
I18N = SRC.parent / "i18n" / "alt-things.json"
data = json.loads(I18N.read_text()) if I18N.exists() else {"dict": {}, "patterns": [], "skip": ""}
moved = 0
def sub(m):
    global moved
    en, zh = dec(m.group(1)), dec(m.group(2))
    k = en.strip()
    if not re.search(r"[A-Za-z]", k) or k in conflict or " ".join(k.split()) != k:
        return m.group(0)
    data["dict"][k] = zh.strip(); moved += 1
    return 'T("' + m.group(1) + '")'
js = PAIR.sub(sub, js)
js = js.replace('const T=(en,zh)=>ZH()?zh:en;', 'const T=(en,zh)=>zh===undefined?(ZH()&&window.__tr?window.__tr(en):en):(ZH()?zh:en);')
I18N.write_text(json.dumps(data, ensure_ascii=False, indent=1))
print("i18n: moved", moved, "pairs; dict", len(data["dict"]), "keys; conflicts kept inline", len(conflict))
html = f"""<title>Things AI Alt</title>
<meta name="claude:viewport-fit-sides" content="cover">
<script type="application/json" id="claude-artifacts-manifest">{{"permissions":["notifications","shortcuts","menu-bar"]}}</script>
<style>
{"".join((SRC / f).read_text() for f in ["style1.css","style2.css","style3.css","ask_entry.css","ask_attach.css","ask_things.css"])}
</style>
{(SRC / "body.html").read_text()}
<script>
{js}
</script>
"""
with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f:
    f.write(js)
r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
if r.returncode:
    sys.exit("syntax error, not written:\n" + r.stderr[:3000])
OUT.write_text(html)
print("wrote", OUT, OUT.stat().st_size, "bytes")
