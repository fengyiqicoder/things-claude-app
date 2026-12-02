#!/bin/bash
# Things AI Alt: rebuild apps/alt-things/index.html from src/, then the maintainer steps. Refuses to finish if a marker is missing.
set -e
W=$SCRATCH/alt-things2
R=$STORE_REPO
APP=$R/apps/alt-things/index.html
python3 $W/src/build.py "$APP"
cp $W/i18n/alt-things.json $R/data/i18n/alt-things.json
(cd $R && python3 data/i18n/apply.py alt-things && python3 data/icons/apply_dock_icons.py alt-things && python3 data/apply_install_prompt.py alt-things)
for k in 'DOCK_ART' 'INSTALL_PROMPT' 'st!=="installed"'; do grep -q -- "$k" "$APP" || { echo "BUILD REFUSED: $k missing"; exit 1; }; done
# syntax check of every inline script of the final file
node -e '
const s=require("fs").readFileSync(process.argv[1],"utf8");const re=/<script(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g;let m,i=0,bad=0;
while((m=re.exec(s))){i++;try{new Function(m[1])}catch(e){bad++;console.log("ERR script",i,e.message)}}console.log("scripts",i,"bad",bad);process.exit(bad?1:0)' "$APP"
echo "BUILD OK $(wc -c < $APP) bytes"
