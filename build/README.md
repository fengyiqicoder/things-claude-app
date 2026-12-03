# Build

`../index.html` is generated from the files in this folder. From this folder run:

    bash mk.sh

`mk.sh` joins `src/` into one page (`src/build.py`, which also updates `i18n/alt-things.json`), copies the dictionary to the store, then runs the store's three after-build steps (`data/i18n/apply.py`, `data/icons/apply_dock_icons.py`, `data/apply_install_prompt.py`) and checks script syntax. `src/README.md` describes the files.

The build writes `$STORE_REPO/apps/alt-things/index.html`, so it needs a checkout of [Claude AppStore](https://github.com/fengyiqicoder/claude-appstore). Paths written as `$STORE_REPO` (that checkout) and `$SCRATCH` (the folder that holds this `build/` folder, renamed `alt-things2`) are placeholders and must be set before building: replace them in the scripts (the Python files use them as literal text). It needs Python 3 and Node, and no network.

Checked on 2026-12-03: with the store at the commit that shipped this `index.html`, the build reproduces it and the dictionary in `../i18n/` byte for byte.

- `FEATURES.md` generator and tests are not included (`src/README.md` mentions a `../t/` test folder that is not part of this repo).
