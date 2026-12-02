# Things AI Alt — sources

The deliverable is `apps/alt-things/index.html` in the claude-appstore repo. It is assembled from these files:

- `style.css` — all styles (light/dark tokens on :root)
- `body.html` — static markup (sidebar, list, bottom bar, Ask Claude panel)
- `01-core.js` … `08-shell.js` — the script, concatenated in name order:
  core helpers, dates and the natural-language date parser, icons · data model, sanitising, storage, merge, undo, repeats ·
  views and the to-do card · popovers, pickers, Quick Find, Quick Entry, tag manager · commands, menus, keyboard, drag and drop ·
  import/export (sql.js for Things' main.sqlite, Things JSON, text, Todoist CSV) · Ask Claude and AI generation · settings, desktop app, boot

Rebuild:

    python3 build.py            # writes apps/alt-things/index.html and runs data/i18n/apply.py alt-things
    python3 build.py --no-i18n  # without the Chinese UI runtime

Test data: `python3 make_sample_db.py sample.sqlite` builds a made-up Things database to the public schema
(`--hostile` adds script payloads and broken rows). Tests live in `../t/` (Playwright, `node <file>.mjs`).
