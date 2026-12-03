# Things AI Alt: feature map

Original: Things 3.24.2 for Mac (Cultured Code), Mac App Store build, read on screen and from the bundle on 2026-12-01 (`bench/things/THINGS_INVENTORY.md`, `THINGS_LIVE.md`, `menus_live_zh.txt`). One row per inventory row of the original; nothing is left without a decision.

**Rows: 433. CODE 249 · AI 8 · LOCAL 19 · REMOVED 157.** Quadrant one (many users + frequent) controls: 76, all CODE; tested by control family in the matrix below (not one test per row). Three CODE rows are not built yet (marked NOT BUILT YET, P2).

Decisions: **CODE** hand-built, same place/name/shortcut as the original · **AI** Claude does it behind the same control · **LOCAL** the networked/system feature replaced by a local equivalent in the same slot · **REMOVED** not in the interface (networked, a system integration the owner deleted, or something an artifact window cannot do), never shown disabled.

## Layout map (main window, 720x877 default)
| Region | Original | Here |
|---|---|---|
| Title bar | traffic lights left (in the sidebar), "new window" icon top right, sync cloud while syncing | installed app: macOS draws the traffic lights (hiddenInset, position 19,19); browser tab: a menu button sits in that corner. Top right: **Ask Claude ✦ (⇧⌘X)** in the new-window slot (new window removed: an artifact cannot open a second window); no cloud |
| Sidebar (189 pt + 1 pt divider) | Inbox · Today, Upcoming, Anytime, Someday · Logbook, Trash · areas (bold, cube) with projects (progress pie); untitled = dim "New Area"/"New Project" | same order, 24 pt rows, 16 pt gaps, own icon drawings in the same colours |
| Sidebar bottom (40 pt) | "+ New List", sliders | same; sliders opens Settings |
| List column | icon + 22 pt title; groups with pie + hairline; 12 pt checkbox rows (28 pt); "Show N more" (3 per project in Anytime); empty lists show a large dim glyph | same; Today/Upcoming have no calendar-permission card (Calendar events deleted by the owner) |
| Bottom toolbar (40 pt) | + · When · Move · Quick Find; project: + · New Heading · When · Move · Quick Find; open to-do: Move · Delete · More | same |
| Menus | Things · File · Edit · View · Items · Window · Help | installed on macOS: native menu bar with the same menus (Claude adds its own first menu); browser tab / Windows: the corner menu button |

## Claude
- First-level entry: **Ask Claude** button at the top right and **⇧⌘X / Ctrl+Shift+X**. ⇧⌘Y (the first choice in ALT_GUIDE) is Log Completed in Things, so it was not used. ⇧⌘X is not used by Things (shortcuts.tsv, menus), Chrome, Safari, macOS or Windows.
- Natural-language capture: Quick Entry ✦ button ("tomorrow 3pm call dentist #health" → title, When, reminder time, tag). Date, time and #tags are read locally first; Claude fills the rest (sample.json, validated). Without Claude the local reading is kept.
- Plan My Today, Break Project into To-Dos (project ••• menu), Turn Notes into To-Dos, Break into Checklist, Weekly Review: Claude proposes operations, the person ticks what to apply, one undo step.
- Ask Claude panel: tools `query_items` and `apply_operations` (create_todo, create_project, create_heading, create_area, update_items, complete_items, cancel_items, reopen_items, trash_items, move_items, …); every change is one undo step with a verified summary and Undo; a reply never claims a change that did not happen.
- Failure paths handled: no Claude (use → null), not granted, rate limited, network error, refused, too large, garbage JSON, truncated answer, Stop. **Tests use a stubbed Claude; answers of the real Claude are untested.**


## Main menu

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| menu bar | Things | CODE | other | hand-built |
| menu bar | File | CODE | other | hand-built |
| menu bar | Edit | CODE | other | hand-built |
| menu bar | View | CODE | other | hand-built |
| menu bar | Items | CODE | other | hand-built |
| menu bar | Window | CODE | other | hand-built |
| menu bar | Help | CODE | other | hand-built |
| Things | About Things | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Things | Rate Things… | REMOVED | - | networked (App Store / update server / support website) |
| Things | Check for Updates… | REMOVED | - | networked (App Store / update server / support website) |
| Things | Purchase Things… | REMOVED | - | purchase/licence: networked |
| Things | License… | REMOVED | - | purchase/licence: networked |
| Things | Things Settings… | CODE | other | hand-built |
| Things | Empty Trash… | CODE | other | hand-built |
| Things | Services | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Things | Hide Things | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Things | Hide Others | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Things | Show All | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Things | Quit Things | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Things | Quit and Close All Windows | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| File | New To-Do | CODE | Q1 | hand-built |
| File | New Repeating To-Do | CODE | other | new to-do card; after the title is typed and the card closes, the Repeat dialog opens (QA r1: it used to do nothing) |
| File | New Heading | CODE | Q1 | hand-built |
| File | New Heading with Selection | CODE | other | hand-built |
| File | New Project | CODE | Q1 | hand-built |
| File | New Area | CODE | other | hand-built |
| File | Update with Things Cloud | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| File | New Things Window | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| File | Close | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| File | Close All | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| File | Import | CODE | other | hand-built |
| File > Import | Import From Reminders… | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| File > Import | Import From Todoist… | LOCAL | - | Todoist CSV export imported from a file (no Todoist login) |
| File > Import | Import From Other Apps… | LOCAL | - | local file import: Things JSON, plain text, CSV from any app (columns mapped locally, Claude maps unknown headers) |
| File > Import | Import Demo Database | REMOVED | - | unlocalised debug/unreleased string in the binary, not shipped UI |
| File | Add Contact… | REMOVED | - | Contacts list: deprecated in the original, no contacts in the data model |
| File | Page Setup… | CODE | other | Scope / Font Size / Notes options, then Print |
| File | Print… | LOCAL | - | installed app: window.print; browser tab: the list is exported as Markdown (artifacts may not call print) |
| Edit | Undo | CODE | Q1 | hand-built |
| Edit | Redo | CODE | Q1 | hand-built |
| Edit | Cut | CODE | Q1 | hand-built |
| Edit | Copy | CODE | Q1 | hand-built |
| Edit | Paste | CODE | Q1 | hand-built |
| Edit | Move Here | CODE | other | hand-built |
| Edit | Duplicate | CODE | Q1 | hand-built |
| Edit | Delete | CODE | Q1 | hand-built |
| Edit | Select All | CODE | Q1 | hand-built |
| Edit | Quick Find… | CODE | Q1 | hand-built |
| Edit | Find in Text… | CODE | other | dialog that finds/replaces inside the open note |
| Edit | Find and Replace in Text… | CODE | other | dialog that finds/replaces inside the open note |
| Edit > Find in Text | Find Next / Find Previous | CODE | other | Find in Text dialog: Next |
| Edit | Markdown | CODE | other | hand-built |
| Edit > Markdown | Bold | CODE | other | hand-built |
| Edit > Markdown | Italic | CODE | other | hand-built |
| Edit > Markdown | Strikethrough | CODE | other | hand-built |
| Edit > Markdown | Highlight | CODE | other | hand-built |
| Edit > Markdown | Heading | CODE | other | hand-built |
| Edit > Markdown | List | CODE | other | hand-built |
| Edit > Markdown | Numbered List | CODE | other | hand-built |
| Edit > Markdown | Task List | CODE | other | hand-built |
| Edit > Markdown | Link | CODE | other | hand-built |
| Edit > Markdown | Code | CODE | other | hand-built |
| Edit > Markdown | Code Block | CODE | other | hand-built |
| Edit > Markdown | Indentation | CODE | other | Increase/Decrease Indent items |
| Edit > Markdown | Increase Indent | CODE | other | hand-built |
| Edit > Markdown | Decrease Indent | CODE | other | hand-built |
| Edit > Markdown | Learn More… | CODE | other | Markdown help dialog (local) |
| Edit > Markdown | Quote | CODE | other | hand-built |
| Edit > Markdown | Move Line Up / Move Line Down | REMOVED | - | unlocalised debug/unreleased string in the binary, not shipped UI |
| Edit | Spelling and Grammar | AI | other | Claude corrects the open note (sample.json → replaced text, one undoable change) |
| Edit > Spelling and Grammar | Show Spelling and Grammar | AI | other | Claude corrects the open note (sample.json → replaced text, one undoable change) |
| Edit > Spelling and Grammar | Check Spelling | AI | other | Claude corrects the open note (sample.json → replaced text, one undoable change) |
| Edit > Spelling and Grammar | Check Spelling While Typing | REMOVED | - | browser text services handle these in the text field; the page cannot toggle them |
| Edit > Spelling and Grammar | Check Grammar With Spelling | REMOVED | - | browser text services handle these in the text field; the page cannot toggle them |
| Edit > Spelling and Grammar | Correct Spelling Automatically | REMOVED | - | browser text services handle these in the text field; the page cannot toggle them |
| Edit | Substitutions | AI | other | Claude corrects the open note (sample.json → replaced text, one undoable change) |
| Edit > Substitutions | Show Substitutions | REMOVED | - | browser text services handle these in the text field; the page cannot toggle them |
| Edit > Substitutions | Smart Copy/Paste | REMOVED | - | browser text services handle these in the text field; the page cannot toggle them |
| Edit > Substitutions | Smart Quotes | AI | other | Claude corrects the open note (sample.json → replaced text, one undoable change) |
| Edit > Substitutions | Smart Dashes | AI | other | Claude corrects the open note (sample.json → replaced text, one undoable change) |
| Edit > Substitutions | Text Replacement | REMOVED | - | browser text services handle these in the text field; the page cannot toggle them |
| Edit | Transformations | CODE | other | Edit menu, acts on the focused text field (speech: speechSynthesis) |
| Edit > Transformations | Make Upper Case | CODE | other | Edit menu, acts on the focused text field (speech: speechSynthesis) |
| Edit > Transformations | Make Lower Case | CODE | other | Edit menu, acts on the focused text field (speech: speechSynthesis) |
| Edit > Transformations | Capitalize | CODE | other | Edit menu, acts on the focused text field (speech: speechSynthesis) |
| Edit | Speech | CODE | other | Edit menu, acts on the focused text field (speech: speechSynthesis) |
| Edit > Speech | Start Speaking | CODE | other | Edit menu, acts on the focused text field (speech: speechSynthesis) |
| Edit > Speech | Stop Speaking | CODE | other | Edit menu, acts on the focused text field (speech: speechSynthesis) |
| View | Go To | CODE | other | hand-built |
| View > Go To | Inbox | CODE | Q1 | hand-built |
| View > Go To | Today | CODE | Q1 | hand-built |
| View > Go To | Upcoming | CODE | Q1 | hand-built |
| View > Go To | Anytime | CODE | Q1 | hand-built |
| View > Go To | Someday | CODE | Q1 | hand-built |
| View > Go To | Logbook | CODE | Q1 | hand-built |
| View > Go To | All Projects | CODE | other | hand-built |
| View > Go To | Deadlines | CODE | other | hand-built |
| View > Go To | Repeating | CODE | other | hand-built |
| View > Go To | Tomorrow / Logged Projects | CODE | other | hand-built |
| View | Toggle Sidebar | CODE | other | hand-built |
| View | Show Toolbar | CODE | other | hand-built |
| View | Next Action Steps | CODE | other | View ▸ Next Action Steps: how many to-dos per project Anytime/Someday show (1, 2, 3, 5, All) |
| View | Number of Remaining Project Steps Displayed | CODE | other | View ▸ Next Action Steps: how many to-dos per project Anytime/Someday show (1, 2, 3, 5, All) |
| View | Customize Touch Bar… | REMOVED | - | Touch Bar: not available to a web page |
| View | (explanatory text of this pane) | REMOVED | - | unlocalised debug/unreleased string in the binary, not shipped UI |
| Items | Open | CODE | Q1 | hand-built |
| Items | Open in New Window | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| Items | When… | CODE | Q1 | hand-built |
| Items | Move… | CODE | Q1 | hand-built |
| Items | Tags… | CODE | Q1 | hand-built |
| Items | Deadline… | CODE | Q1 | hand-built |
| Items | Complete | CODE | Q1 | hand-built |
| Items > Complete | Mark as Completed | CODE | Q1 | hand-built |
| Items > Complete | Mark as Canceled | CODE | Q1 | hand-built |
| Items > Complete | Mark as Incomplete | CODE | other | hand-built |
| Items | Shortcuts | CODE | other | hand-built |
| Items > Shortcuts | When | CODE | other | hand-built |
| Items > Shortcuts | Today | CODE | Q1 | hand-built |
| Items > Shortcuts | This Evening | CODE | Q1 | hand-built |
| Items > Shortcuts | Someday | CODE | Q1 | hand-built |
| Items > Shortcuts | Clear | CODE | Q1 | hand-built |
| Items > Shortcuts | Start date ±1 day / ±1 week; Deadline ±1 day / ±1 week | CODE | other | hand-built |
| Items | Rename | CODE | other | context menus and heading menu |
| Items | Repeat… | CODE | other | hand-built |
| Items > Repeat | Edit Rule… | CODE | other | hand-built |
| Items > Repeat | Show Previous Copy | CODE | other | NOT BUILT YET (open, P2): planned as code (the template's Repeat dialog has Create Next Copy / Pause / Stop) |
| Items > Repeat | Create Next Copy | CODE | other | hand-built |
| Items > Repeat | Toggle Paused | CODE | other | repeat template controls |
| Items > Repeat | Pause | CODE | other | hand-built |
| Items > Repeat | Resume | CODE | other | hand-built |
| Items > Repeat | Stop | CODE | other | hand-built |
| Items | Get Info | CODE | other | Get Info dialog with created/modified/completed dates |
| Items | Convert to Project… | CODE | other | hand-built |
| Items | Remove From Project / Area | CODE | other | hand-built |
| Items | Show in List | CODE | other | hand-built |
| Items | Show in Project | CODE | other | hand-built |
| Items | Show in Area | CODE | other | hand-built |
| Items | Remove From Contact | REMOVED | - | Contacts list: deprecated in the original, no contacts in the data model |
| Items | Share… | LOCAL | - | Share… opens a local dialog: copy as text or save as Markdown |
| Items | Log Completed | CODE | other | hand-built |
| Items | Empty Trash… | CODE | other | hand-built |
| Items | Archive Heading / Restore Heading | CODE | other | heading menu |
| Items | Put Back / Reactivate | CODE | other | hand-built |
| Items | (explanatory text of this pane) | REMOVED | - | unlocalised debug/unreleased string in the binary, not shipped UI |
| Window | Minimize | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Window | Minimize All | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Window | Zoom | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Window | Tags | CODE | other | hand-built |
| Window | Quick Entry | LOCAL | - | global shortcut ⌃⇧Space in the installed app (desktop.globalShortcut needs two modifiers); ⌃Space inside the window |
| Window | Bring All to Front | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Window | (window list) | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Help | Create Tutorial Project | CODE | other | adds a short tutorial project written for this app (not the vendor text) |
| Help | Keyboard Shortcuts | LOCAL | - | Help ▸ Keyboard Shortcuts opens a local list instead of the web page |
| Help | Support | REMOVED | - | networked (App Store / update server / support website) |
| Help | (Search) | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |

## Dock menu

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| Dock icon menu | New To-Do | REMOVED | - | Dock menu: the host accepts dock.setMenu but does not show it yet (desktop.d.ts) |
| Dock icon menu | New Window | REMOVED | - | Dock menu: the host accepts dock.setMenu but does not show it yet (desktop.d.ts) |
| Dock icon | Badge count | LOCAL | - | Dock badge in the installed app (desktop.app.dock.setBadge), set by Settings ▸ Badge count |

## Main window

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| title bar right | Open New Window | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| title bar | (list title in title area when sidebar hidden) | CODE | other | the list title opens the navigation popover when the sidebar is hidden (QA r1) |
| sidebar | Inbox | CODE | Q1 | hand-built |
| sidebar | Today | CODE | Q1 | hand-built |
| sidebar | Upcoming | CODE | Q1 | hand-built |
| sidebar | Anytime | CODE | Q1 | hand-built |
| sidebar | Someday | CODE | Q1 | hand-built |
| sidebar | Logbook | CODE | Q1 | hand-built |
| sidebar | Trash | CODE | Q1 | hand-built |
| sidebar | Reminders Inbox | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| sidebar | Contacts (deprecated) | REMOVED | - | Contacts list: deprecated in the original, no contacts in the data model |
| sidebar | (explanatory text of this pane) | CODE | other | hand-built |
| sidebar | Collapse Area / Expand Area | CODE | other | hand-built |
| sidebar bottom | New List | CODE | other | hand-built |
| sidebar bottom | Settings (gear) | CODE | other | sidebar sliders button opens Settings |
| sidebar edge | sidebar drag handle | REMOVED | - | the window size belongs to the host; sidebar width is fixed at the original default |
| list header | list title + icon | CODE | Q1 | hand-built |
| list header | ••• (More) button | CODE | other | hand-built |
| list header | project progress pie | CODE | other | hand-built |
| list header | project notes | CODE | other | hand-built |
| list header | tag filter bar | CODE | other | hand-built |
| list header | Filter by Tag | CODE | other | hand-built |
| list body | calendar events block | REMOVED | - | Calendar events (owner decision: deleted) |
| list body | New in Today banner | CODE | other | NOT BUILT YET (open, P2): planned as code |
| list body | This Evening section | CODE | other | hand-built |
| list body | moved out of the Inbox | CODE | other | NOT BUILT YET (open, P2): planned as code |
| list body | (explanatory text of this pane) | CODE | other | hand-built |
| list body | Upcoming day headers | CODE | other | hand-built |
| list body | Deadlines list sections | CODE | other | hand-built |
| list body | empty-state text | CODE | other | hand-built |
| list body | No to-dos completed today / N to-dos completed today | CODE | other | hand-built |
| bottom toolbar | New To-Do (Magic Plus) | CODE | Q1 | hand-built |
| bottom toolbar | New Heading | CODE | Q1 | hand-built |
| bottom toolbar | When (calendar) | CODE | Q1 | hand-built |
| bottom toolbar | Move (arrow) | CODE | Q1 | hand-built |
| bottom toolbar | Quick Find (magnifier) | CODE | Q1 | hand-built |
| bottom toolbar | Delete (trash) / Log Now / Empty Trash | CODE | other | hand-built |
| bottom toolbar | toolbar tooltips with key equivalent | CODE | other | tooltips carry the shortcut |

## To-do row & card

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| row | checkbox | CODE | Q1 | hand-built |
| row | title | CODE | Q1 | hand-built |
| row | indicators | CODE | other | hand-built |
| row | Overdue N days / N days ago | CODE | other | hand-built |
| card | Title field | CODE | Q1 | hand-built |
| card | Notes | CODE | Q1 | hand-built |
| card | Checklist | CODE | Q1 | hand-built |
| card | Tags tokens + Add Tags | CODE | Q1 | hand-built |
| card | When button | CODE | Q1 | hand-built |
| card | Deadline button (flag) | CODE | Q1 | hand-built |
| card | Checklist button | CODE | other | hand-built |
| card | related links (parent) | CODE | other | hand-built |
| card | Created on / Completed on | CODE | other | Get Info dialog with created/modified/completed dates |
| card | repeat info line | CODE | other | hand-built |

## Popovers

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| When popover | search field (natural language) | CODE | Q1 | hand-built |
| When popover | Today | CODE | Q1 | hand-built |
| When popover | This Evening | CODE | Q1 | hand-built |
| When popover | calendar grid | CODE | Q1 | hand-built |
| When popover | Someday | CODE | Q1 | hand-built |
| When popover | Add Reminder | CODE | other | hand-built |
| When popover | Clear | CODE | Q1 | hand-built |
| When popover | Done | CODE | other | hand-built |
| Deadline popover | calendar + search | CODE | other | hand-built |
| Deadline popover | Clear | CODE | Q1 | hand-built |
| Tags popover | tag list with checkmarks + search | CODE | other | hand-built |
| Tags popover | New Tag “…” | CODE | other | hand-built |
| Tags popover | Clear | CODE | Q1 | hand-built |
| Tags popover | Manage Tags | CODE | other | hand-built |
| Move popover | search field | CODE | other | hand-built |
| Move popover | Inbox / list of areas & projects | CODE | other | hand-built |
| Move popover | No Project / No Area | CODE | other | "No Project" entry for items that have a project or area (added in QA r1; it was missing) |
| Move popover | New Project “…” | CODE | other | typed name with no match offers New Project “…” and moves the items into it (added in QA r1; it was missing) |
| Quick Find popover | search field | CODE | other | hand-built |
| Quick Find popover | result groups | CODE | other | hand-built |
| Quick Find popover | Continue Search | CODE | other | hand-built |
| Quick Find popover | Load more | CODE | other | Quick Find: Continue Search / more results |
| Navigation popover | list of all lists | CODE | other | ⇧⌘O or a click on the list title while the sidebar is hidden (added in QA r1; it was missing) |
| Repeat confirm alerts | Update Rule / Create Copy Now / exception | CODE | other | hand-built |
| Delete confirm alerts | Delete N To-Dos / Projects / Areas / Headings | CODE | other | hand-built |
| Complete project alert | open to-dos remain | CODE | other | hand-built |
| Large edit alert | Allow Large Edits | REMOVED | - | Shortcuts app (owner decision: deleted) |

## Context menus

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| to-do (⌃-click in list) | Open | CODE | Q1 | hand-built |
| to-do (⌃-click in list) | Open in New Window | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| to-do (⌃-click in list) | When… | CODE | Q1 | hand-built |
| to-do (⌃-click in list) | Move… | CODE | Q1 | hand-built |
| to-do (⌃-click in list) | Tags… | CODE | Q1 | hand-built |
| to-do (⌃-click in list) | Deadline… | CODE | Q1 | hand-built |
| to-do (⌃-click in list) | Complete ▸ | CODE | other | hand-built |
| to-do (⌃-click in list) | Shortcuts ▸ | CODE | other | hand-built |
| to-do (⌃-click in list) | Repeat ▸ | CODE | other | hand-built |
| to-do (⌃-click in list) | Get Info | CODE | other | Get Info dialog with created/modified/completed dates |
| to-do (⌃-click in list) | Convert to Project… | CODE | other | hand-built |
| to-do (⌃-click in list) | Remove From Project/Area | CODE | other | hand-built |
| to-do (⌃-click in list) | Show in Project / Show in Area | CODE | other | hand-built |
| to-do (⌃-click in list) | Duplicate | CODE | Q1 | hand-built |
| to-do (⌃-click in list) | Delete | CODE | Q1 | hand-built |
| to-do (⌃-click in list) | Share… | LOCAL | - | Share… opens a local dialog: copy as text or save as Markdown |
| to-do (⌃-click in list) | Ask Siri | AI | other | questions about your lists go to Ask Claude (⇧⌘X) instead of Siri; tool: query_items |
| heading (⌃-click or •••) | Duplicate Heading | CODE | other | hand-built |
| heading (⌃-click or •••) | Convert to Project… | CODE | other | hand-built |
| heading (⌃-click or •••) | Archive | CODE | other | heading menu |
| heading (⌃-click or •••) | Restore Heading | CODE | other | heading menu |
| heading (⌃-click or •••) | Move… | CODE | Q1 | hand-built |
| heading (⌃-click or •••) | Delete Heading | CODE | other | hand-built |
| sidebar project/area | Open in New Window | REMOVED | - | a second window cannot be opened from an artifact; closing/quitting belongs to the host window |
| sidebar project/area | Move… | CODE | Q1 | hand-built |
| sidebar project/area | Complete Project | CODE | other | hand-built |
| sidebar project/area | Duplicate Project | CODE | other | hand-built |
| sidebar project/area | Delete Project | CODE | other | hand-built |
| sidebar project/area | Delete Area | CODE | other | hand-built |
| sidebar project/area | Remove Contact | REMOVED | - | Contacts list: deprecated in the original, no contacts in the data model |
| Trash list | Put Back | CODE | other | hand-built |
| Trash list | Empty Trash | CODE | other | hand-built |
| Logbook item | Reactivate / Mark as Incomplete | CODE | other | hand-built |
| notes text | (explanatory text of this pane) | CODE | other | hand-built |
| checkbox (⌃-click) | Mark as Completed / Canceled / Incomplete | CODE | other | hand-built |

## Quick Entry

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| floating panel | title / notes / checklist / tags / when / deadline | CODE | other | hand-built |
| floating panel | Inbox (destination button) | CODE | Q1 | hand-built |
| floating panel | Cancel / Save | CODE | Q1 | hand-built |
| floating panel | Quick Entry with Autofill | REMOVED | - | Autofill reads the front app (needs Things Helper + Apple Events): not possible |

## Tags window

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| window ⌃⌘T | tag tree | CODE | other | hand-built |
| window | New Tag | CODE | other | hand-built |
| window | Edit Tag (title, parent, shortcut) | CODE | other | hand-built |
| window | Delete Tag | CODE | other | hand-built |
| window | ••• button | CODE | other | hand-built |

## Settings

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| toolbar tabs (order by Priority 200..600) | General | CODE | other | hand-built |
| toolbar tabs (order by Priority 200..600) | Things Cloud | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| toolbar tabs (order by Priority 200..600) | Quick Entry | CODE | Q1 | hand-built |
| toolbar tabs (order by Priority 200..600) | Reminders | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| toolbar tabs (order by Priority 200..600) | Calendar | REMOVED | - | Calendar events (owner decision: deleted) |
| General pane | Move completed items to Logbook: | CODE | other | hand-built |
| General pane | Badge count: | LOCAL | - | Dock badge in the installed app (desktop.app.dock.setBadge), set by Settings ▸ Badge count |
| General pane | Appearance: | CODE | other | hand-built |
| General pane | Text Size: | CODE | other | Settings ▸ General text size slider + Default |
| General pane | Default | CODE | other | Settings ▸ General text size slider + Default |
| General pane | Group to-dos in the Today list by project or area | CODE | other | hand-built |
| General pane | Preserve window width when resizing sidebar | REMOVED | - | the window size belongs to the host; sidebar width is fixed at the original default |
| General pane | Enable Spotlight integration | REMOVED | - | Spotlight index is a system integration the artifact cannot write |
| General pane | (explanatory text of this pane) | REMOVED | - | Spotlight index is a system integration the artifact cannot write |
| General pane | Enable Things URLs | REMOVED | - | Things URL scheme (owner decision: deleted) |
| General pane | Manage | CODE | other | hand-built |
| General pane | (explanatory text of this pane) | REMOVED | - | Shortcuts app (owner decision: deleted) |
| General pane | Automatically check for updates: | REMOVED | - | networked (App Store / update server / support website) |
| General pane | Week starts on / Calendar Week | CODE | other | hand-built |
| Things Cloud pane | (explanatory text of this pane) | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Your Account: | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Edit Account | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Last Updated: | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Mail to Things: | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | (explanatory text of this pane) | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Manage | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Learn More | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Troubleshooting | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | (explanatory text of this pane) | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Resume | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud pane | Cancel | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Quick Entry pane | Enable shortcut for Quick Entry: | LOCAL | - | global shortcut ⌃⇧Space in the installed app (desktop.globalShortcut needs two modifiers); ⌃Space inside the window |
| Quick Entry pane | (explanatory text of this pane) | LOCAL | - | global shortcut ⌃⇧Space in the installed app (desktop.globalShortcut needs two modifiers); ⌃Space inside the window |
| Quick Entry pane | Enable shortcut for Quick Entry with Autofill:  | REMOVED | - | Autofill reads the front app (needs Things Helper + Apple Events): not possible |
| Quick Entry pane | (explanatory text of this pane) | REMOVED | - | Autofill reads the front app (needs Things Helper + Apple Events): not possible |
| Quick Entry pane | Learn More | REMOVED | - | Autofill and its help link (needs the Things Helper / web page) |
| Quick Entry pane | Quick Entry saves to  | CODE | other | hand-built |
| Reminders pane | (explanatory text of this pane) | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Reminders pane | Show to-dos from | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Reminders pane | (explanatory text of this pane) | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Reminders pane | Open Reminders Importer | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Reminders pane | Learn More | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Calendar pane | Show Calendar Events in Today and Upcoming lists | REMOVED | - | Calendar events (owner decision: deleted) |

## Dialogs & sheets

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| Repeat dialog (⇧⌘R) | Repeat | CODE | other | hand-built |
| Repeat dialog (⇧⌘R) | Every | CODE | other | hand-built |
| Repeat dialog (⇧⌘R) | Ends: | CODE | other | hand-built |
| Repeat dialog (⇧⌘R) | Next: | CODE | other | hand-built |
| Repeat dialog (⇧⌘R) | Add reminders | CODE | other | hand-built |
| Repeat dialog (⇧⌘R) | Add deadlines | CODE | other | hand-built |
| Repeat dialog (⇧⌘R) | OK | CODE | other | hand-built |
| Repeat dialog (⇧⌘R) | Cancel | CODE | other | hand-built |
| Print sheet (with preview) | Scope: | LOCAL | - | installed app: window.print; browser tab: the list is exported as Markdown (artifacts may not call print) |
| Print sheet (with preview) | Font Size: | LOCAL | - | installed app: window.print; browser tab: the list is exported as Markdown (artifacts may not call print) |
| Print sheet (with preview) | Notes: | LOCAL | - | installed app: window.print; browser tab: the list is exported as Markdown (artifacts may not call print) |
| Print sheet (with preview) | Print | LOCAL | - | installed app: window.print; browser tab: the list is exported as Markdown (artifacts may not call print) |
| Print sheet (with preview) | Cancel | LOCAL | - | installed app: window.print; browser tab: the list is exported as Markdown (artifacts may not call print) |
| Reminders Import window | Reminders Import | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Reminders Import window | Include completed to-dos | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Reminders Import window | Import Now | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Reminders Import window | Learn More | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| URL scheme sheet | Things URLs | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme sheet | Authentication Token | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme sheet | Copy | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme sheet | Generate New Token | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme sheet | Read Documentation | REMOVED | - | Things URL scheme (owner decision: deleted) |
| Mail to Things sheet | Enable “Mail to Things” | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Mail to Things sheet | Email Address | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Mail to Things sheet | Copy Address | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Mail to Things sheet | Done | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud setup | Log In | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud setup | Create New Account | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud setup | Accept Terms of Service | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud setup | Verify Your Email Address | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud setup | Forgot Password? | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud setup | Continue | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Account editor | Change Password | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Account editor | Delete Account | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Account editor | Forgot Password | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Account editor | Save | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Password prompt | Enter Password for Things Cloud | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| License window (direct build) | Things License | REMOVED | - | purchase/licence: networked |
| License window (direct build) | Enter License Code | REMOVED | - | purchase/licence: networked |
| License window (direct build) | Buy on the App Store | REMOVED | - | purchase/licence: networked |
| License window (direct build) | Subscribe | REMOVED | - | purchase/licence: networked |
| Terms | Agree | REMOVED | - | purchase/licence: networked |
| Terms | Disagree | REMOVED | - | purchase/licence: networked |
| Todoist import | Todoist Import | LOCAL | - | Todoist CSV export imported from a file (no Todoist login) |
| Get Info panel | Created on / Completed on / Modification Date | CODE | other | Get Info dialog with created/modified/completed dates |
| Progress dialog | (progress) | CODE | other | hand-built |

## Integrations

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| URL scheme things:/// | add | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme things:/// | add-project | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme things:/// | update | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme things:/// | update-project | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme things:/// | show | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme things:/// | search | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme things:/// | version | REMOVED | - | Things URL scheme (owner decision: deleted) |
| URL scheme things:/// | json | REMOVED | - | Things URL scheme (owner decision: deleted) |
| AppleScript (Things.sdef) | show quick entry panel | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | show | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | edit | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | move | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | schedule | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | log completed now | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | empty trash | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | add contact named | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | parse quicksilver input | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| AppleScript (Things.sdef) | (explanatory text of this pane) | REMOVED | - | AppleScript: an artifact cannot be scripted by other apps |
| Apple Shortcuts actions | Create To-Do | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Create To-Do with Quick Entry | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Create Heading | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Create Project | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Find Items | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Get Items | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Get Selected Items | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Edit Items | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Duplicate Items | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Delete Items | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Open List | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Show Items | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Apple Shortcuts actions | Run Things URL | REMOVED | - | Things URL scheme (owner decision: deleted) |
| Apple Shortcuts actions | Add To-Do | REMOVED | - | Shortcuts app (owner decision: deleted) |
| Widgets | List | REMOVED | - | macOS widgets cannot be installed by an artifact |
| Widgets | Up Next | REMOVED | - | macOS widgets cannot be installed by an artifact |
| Widgets | Today’s Progress | REMOVED | - | macOS widgets cannot be installed by an artifact |
| Widgets | New To-Do | REMOVED | - | macOS widgets cannot be installed by an artifact |
| Share extension | Add to Things | REMOVED | - | share sheet extension (owner decision: deleted) |
| Services menu | (none declared in Info.plist) | REMOVED | - | standard macOS item provided by the host window (Claude builds the app menu: About, Settings, Quit), not by the page |
| Spotlight | Enable Spotlight | REMOVED | - | Spotlight index is a system integration the artifact cannot write |
| Siri | Siri AI / Ask Siri | AI | other | questions about your lists go to Ask Claude (⇧⌘X) instead of Siri; tool: query_items |
| Notifications | (explanatory text of this pane) | LOCAL | - | reminders post notifications in the installed app; a browser tab shows them in the page |
| Mail to Things | Mail to Things | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Things Cloud | Things Cloud sync + account | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Calendar | Calendar events in Today/Upcoming | REMOVED | - | Calendar events (owner decision: deleted) |
| Reminders | Reminders Inbox + Import | REMOVED | - | Apple Reminders integration (owner decision: deleted) |
| Touch Bar | Customize Touch Bar… | REMOVED | - | Touch Bar: not available to a web page |
| File types | Things Database (.thingsdatabase package) | LOCAL | - | import reads a copy of main.sqlite from the Things database; export as Things JSON, CSV, Markdown and a full backup |
| Handoff | ViewingList user activity | REMOVED | - | Handoff is a system integration the artifact cannot use |
| Local network | faster sync between devices | REMOVED | - | Things Cloud / account / sync: networked (owner decision) |
| Purchase | Trial / licence / App Store | REMOVED | - | purchase/licence: networked |

## Behaviours

| location | control | decision | quadrant | how / why |
|---|---|---|---|---|
| main window | Type Travel | CODE | Q1 | hand-built |
| main window | Space | CODE | Q1 | hand-built |
| main window | Paste lines | CODE | other | hand-built |
| main window | Drag & drop | CODE | Q1 | hand-built |
| main window | Drop from other apps | CODE | other | dropping text/files onto the window imports or creates to-dos |
| main window | Multi-select | CODE | Q1 | hand-built |
| main window | Selection keys | CODE | Q1 | hand-built |
| main window | Navigate | CODE | other | hand-built |
| main window | Slim Mode | CODE | other | ⌘/ hides the sidebar; the list title / ⇧⌘O opens navigation with Show Sidebar and Menu (added in QA r1) |
| main window | Open links | CODE | other | links in notes open with a click |
| main window | Tag shortcuts | CODE | other | hand-built |
| main window | Logbook timing | CODE | other | hand-built |
| main window | Touch (3.25, newer than installed 3.24.2) | REMOVED | - | newer than the version studied; not in 3.24.2 |

## Known limits
- No reference screenshots exist for light mode, English, Trash, project/area pages, the card, popovers, Settings, menus; those were built from THINGS_LIVE.md and checked by eye only (screenshots for review in research/alt-src/things/review/).
- Context menus of headings, Logbook and Trash items, the New List menu and the sidebar sliders menu were not seen on screen in the original; ours follow the help pages.
- Text antialiasing differs from AppKit (Chrome renders slightly lighter glyphs).
- Print: an artifact may not call window.print in a browser tab, so Print exports Markdown there; the installed app prints.
- About 500 Chinese strings built with numbers (ZH()? ternaries) are still inline in the code; 760 plain UI strings go through data/i18n/alt-things.json.
- Not built yet (P2): the temporary 'N to-dos moved out of the Inbox' section, the 'You have N new to-dos' banner in Today, Repeat ▸ Show Previous Copy.
- Find in Text works inside the open note through a small dialog, not the macOS find bar.
- File exchange with the original (Things JSON export opened by real Things, main.sqlite import) is the last gate and is run by the main session in the installed app; not done here.


## Quadrant-one test matrix

Playwright (playwright-core, channel chrome, headless), real mouse and keyboard, localhost server, fixed date 2026-12-01. Result of the last run: **174 passed, 0 failed**. Script: research/alt-src/things/qa-build/behave.mjs.

| control | entries tested | cases | result |
|---|---|---|---|
| New To-Do | ⌘N, Space, toolbar +, Ctrl+N (Windows) | empty list, list with data; IME title | pass |
| Open / close to-do | double-click, Return, Esc, ⌘Return | title edit, notes, checklist | pass |
| Complete / Cancel / Incomplete | checkbox click, ⌘K, ⌥⌘K, Ctrl+K, context menu, multi-select | undo/redo, logging to Logbook | pass |
| When (Today/Evening/date/Someday/reminder) | ⌘T ⌘E ⌘O ⌘R ⌘S, toolbar calendar, typed date, ⌃] | Upcoming placement | pass |
| Deadline | ⇧⌘D typed, ⌃. | | pass |
| Tags | ⇧⌘T, new tag from typing | | pass |
| Repeat | ⇧⌘R dialog OK | template created | pass |
| Notes Markdown / checklist | ⌘B, ⇧⌘C, Return adds, tick | IME in notes and checklist | pass |
| Projects / headings / areas | ⌥⌘N, ⇧⌘N, New List ▸ New Area | to-do created inside project | pass |
| Move | ⇧⌘M popover, drag onto sidebar project, drag onto Today | undo | pass |
| Reorder | drag in list, ⌘↓ | | pass |
| Multi-select | ⌘-click, ⇧↓, ⌘A | complete several | pass |
| Delete / Trash | ⌫, toolbar trash (card), Put Back, Empty Trash | confirm | pass |
| Quick Find | ⌘F, toolbar magnifier, type travel, IME | open project, open list | pass |
| Go To | ⌘1–⌘6, ⌘L, ⌘← | | pass |
| Undo / Redo | ⌘Z ⇧⌘Z, Ctrl+Z/Y | to the bottom and back to the top, reload | pass |
| Copy / Paste | ⌘C ⌘V | into Inbox | pass |
| Context menus | to-do row, sidebar project, sidebar area (order = original), Trash row, card ••• | zh | pass |
| Menus | browser menu button, native menu bar (installed) | order Things/File/Edit/View/Items/Window/Help; Items order | pass |
| Settings | ⌘, ; General, Quick Entry; Appearance | light/dark | pass |
| Export / import | Things JSON, backup, restore, plain text, CSV from another app | round trip of the whole library | pass |
| Installed app | native menu, global Quick Entry, notifications, menu bar item, drag strip | | pass |
| Claude | ⇧⌘X, capture, Ask with tool calls, Undo from chat, Plan My Today, Break Project | not_granted, rate_limited, upstream_error, garbage JSON, null, Stop | pass (stub) |
| Removed features | names absent in en and zh UI, menus, Settings | | pass |
| Widths/themes/languages | 1280/900/600/400 × light/dark × en/zh | no errors, no horizontal scroll, no English left in zh | pass |
| Two tabs / blocked storage | merge, storage throwing | | pass |

## File exchange with the original
Not run in this build (last gate per ALT_REGRESSION: the main session drives the installed app and Things side by side).

## Independent QA r1 (2026-12-02)

Done by someone who did not build the app, with a new suite (research/alt-src/things/qa-r1/, `run-all.sh`): Playwright (channel chrome, headless, localhost server with `text/html; charset=utf-8`), real mouse and keyboard, CDP IME composition for Chinese, stubbed Claude and a stubbed desktop capability. The builder's scripts and results were not used as evidence. Before any change the sources rebuilt byte-identical to the shipped file.

**Result on the final build: 397 checks, 397 pass** (b1 core 58 · b2 lists 61 · b3 data 39 · b4 Claude 41 · b5 installed 38 · b6 layout 44 · b7 other-quadrant CODE rows 43 · b8 drag 11 · b9 Windows keys + find 16 · b10 IME + reload 16 · b11 dead buttons 2 (33 buttons clicked) · b12 AI rows 10 · b13 Slim Mode 18).

### Found and fixed
| severity | bug | fix |
|---|---|---|
| P1 | When popover ran off the bottom of the window for rows in the lower half (its height was measured before the calendar was drawn): Reminder field and Clear unreachable | re-placed after the calendar is drawn (When and Deadline) |
| P1 | Reminder time typed with the keyboard was saved wrong: typing 0930 saved 09:03 and closed the popover (change fired after the first minute digit) | the time stays pending; Return or closing the popover commits it |
| P1 | Ask Claude: an operation with an unknown query field (e.g. `{"title":…}`) or an empty query matched every open item, so one bad tool call could reschedule, move or trash the whole library | unknown fields, unknown lists and empty queries are refused with a reason; nothing changes |
| P1 | Copy / Paste of a to-do with notes made a new to-do whose notes became checklist items and lost tags/dates (the clipboard text compare ignored notes) | the copied text is remembered and recognised, so ⌘V duplicates the real items |
| P1 | Things JSON round trip lost the reminder time of Today / This Evening items | written as `today@HH:MM` / `evening@HH:MM`, which Things and our importer read |
| P1 | Spelling / Smart Quotes / Smart Dashes corrections by Claude were outside every undo snapshot: ⌘Z skipped them | the correction is its own undo step |
| P2 | Move popover had no "No Project" and no "New Project “…”" although FEATURES said CODE | both added |
| P2 | File ▸ New Repeating To-Do did nothing (the empty new card was deleted before the Repeat dialog opened) | the card opens; when its title is typed and it closes, the Repeat dialog opens |
| P2 | Slim Mode: with the sidebar hidden (or below 560 px) there was no mouse way back to the sidebar, the lists or (in a browser tab) the menus; Navigation popover / ⇧⌘O did not exist although marked CODE | list title click and ⇧⌘O open navigation (all lists, Show Sidebar, Menu) |
| P2 | Our own CSV export did not import back faithfully: projects became to-dos, "Inbox" became a project, logged items reopened, checklists dropped | importer reads Type / Heading / Checklist / logged / This Evening columns |
| P2 | Dock badge ignored Settings ▸ Badge count (two writers; the overdue count always won) | one writer that follows the setting |
| P2 | Edit ▸ Markdown / Transformations / Find in Text from the browser corner menu did nothing (the menu took focus from the note) | the menu button and menus no longer take focus |
| P2 | Clicking the checkbox of a canceled item turned it into completed instead of reopening it | reopens, as in the original |
| P3 | zh: Markdown items read 删除线 / 高亮 / 编号列表 instead of the original's 删除 / 突出显示 / 编号的列表; four tooltips and two shortcut-list rows stayed English; an English placeholder contained Chinese | corrected |
| P3 | Things ▸ Empty Trash… did not show ⇧⌘⌫ | shown |

### Still open (P2/P3)
- P2 (unchanged, judged correctly P2): "You have N new to-dos" banner, the temporary "N to-dos moved out of the Inbox" section, Repeat ▸ Show Previous Copy. They are feedback / rare commands; nothing a user needs is blocked.
- P3: Upcoming: after a day with to-dos the next day header follows closer than in the original (day blocks otherwise 81 pt like the reference).
- P3: Logbook shows all groups; the original collapses older items behind "更多项 / More Items".
- P3: Checklist tick and checklist drag inside an open card are undone together with the rest of the card edit (one step), not separately.
- P3: Text with a vendor-path (`~/Library/Group Containers/…ThingsMac/`) stays English in zh on purpose.

### Formula audit
- AI rows checked with a stubbed Claude that makes tool calls: Ask (query + create + move, Undo from chat), fake "done" claims flagged "No changes", failed operation reported, Check Spelling (⌘;), Smart Quotes, Smart Dashes (malformed answer → untouched), Plan My Today, Break into Checklist, Break Project into To-Dos, Turn Notes into To-Dos, Ask Siri slot answered from query_items, Capture with Claude in Quick Entry. Failure paths: not_granted, rate_limited, upstream_error, refused, prompt_too_large, session_expired, truncated, malformed JSON, Stop mid-answer (changes before Stop kept and undoable), double send, `claude.use` → null, zh error text, IME Enter in the Ask box. **Answers of the real Claude are untested.**
- ⇧⌘X: not in Things' shortcut list (shortcuts.tsv, live menus), not a Chrome / Safari / macOS default; works from inside an open card and with Ctrl+Shift+X on Windows.
- CODE rows of the "other" quadrant spot-checked (43 checks): Go To All Projects / Deadlines / Repeating, Tomorrow / Logged Projects via Quick Find, ⌥⌘T toolbar, Next Action Steps, Get Info, Remove From Project/Area, ⌘L, ⌘←, Share…, ⇧⌘Y in Manually mode, ⌃] ⌃⇧] ⌃., Convert to Project, Copy/Paste/Cut/Move Here, paste lines, ⌘A, New Repeating To-Do, New Heading with Selection, Complete Project dialog, area Rename / Delete + undo, Tags window, Appearance / Week start / Text Size, Transformations, Markdown list/indent, tutorial project, Keyboard Shortcuts, Print → Markdown in a tab, Daily logging.

### Quadrant-one test matrix (QA r1)
| control | entries tested | cases | result | bug found |
|---|---|---|---|---|
| New To-Do | ⌘N, Space, toolbar +, Magic Plus drag to a position, Ctrl+N (Windows), Quick Entry ⌃Space / global | Inbox, project, area, empty library, 2,000 to-dos; IME; reload 60 ms after typing | pass | — |
| Open / edit / close card | double-click, Return, Esc, ⌘Return, click outside | title, notes (Return moves to notes), checklist; undo/redo of the edit | pass | — |
| Complete / Cancel | checkbox, ⌘K, ⌥⌘K, Ctrl+K, multi-select, Logbook checkbox | logging Immediately / Daily / Manually, undo | pass after fix | canceled checkbox completed instead of reopening (P2, fixed) |
| When / Today / Evening / Someday / Anytime | ⌘S typed tom, sat, in 3 days, 12/25, next fri, 明天, tom 2pm; ⌘T ⌘E ⌘O ⌘R; drag to day / Evening / sidebar Today, Someday | reminder field, unknown text, Esc | pass after fix | popover off-screen (P1), reminder 09:03 (P1), both fixed |
| Deadline | ⇧⌘D typed fri / yesterday, ⌃. | overdue red "1 day ago", pulled into Today, sidebar red badge | pass | — |
| Tags | ⇧⌘T new tag, ⌃+key, ⌃⌥+key filter, ⌃Esc, filter bar click, Tags window | IME in the tag field | pass | — |
| Move | ⇧⌘M (search, New Project “…”, No Project), drag to sidebar project / area / Trash, multi-select drag | undo | pass after fix | New Project / No Project missing (P2, fixed) |
| Reorder | ⌘↑ ⌘↓, drag in Inbox / Today / project, between headings, heading reorder, sidebar project reorder | undo, reload | pass | — |
| Delete / Trash | ⌫, drag to Trash, Put Back, Empty Trash (confirm) | | pass | — |
| Quick Find / type travel | ⌘F, magnifier, typing anywhere, Continue Search (notes, Logbook), tags, special lists | IME Enter | pass | — |
| Go To | ⌘1–⌘6, sidebar, ⌘L, ⌘←, Slim Mode title / ⇧⌘O | sidebar hidden, 400 px | pass after fix | Slim Mode navigation missing (P2, fixed) |
| Projects / headings / areas | ⌥⌘N, ⇧⌘N, ⌥⇧⌘N, New List, heading Convert / Archive, pie | undo convert | pass | — |
| Repeat | ⇧⌘R after completion (every 3 days), weekly schedule; next copy after a week | | pass | — |
| Copy / Paste | ⌘C + paste, paste text lines, ⌘X + ⌥⌘V | to-do with notes and tags | pass after fix | notes turned into checklist (P1, fixed) |
| Undo / Redo | ⌘Z ⇧⌘Z, Ctrl+Z / Ctrl+Y | to the bottom and back to the top exact; reload | pass | — |
| Persistence | reload, two tabs (merge both edits, checklist tick survives other tab's save), storage blocked (banner + Back Up), poisoned storage | | pass | — |
| Import / export | Back Up → Restore exact; Things JSON export → import; CSV export → import; hostile JSON / CSV / Todoist CSV / text / fake SQLite / deep nesting / huge numbers / evil backup | nothing executes, no prototype pollution | pass after fix | Things JSON lost Today reminders (P1); CSV round trip lost structure (P2); fixed |
| Widths / themes / languages | 1280, 900, 720, 600, 400 × light/dark × en/zh | no horizontal scroll, toolbar never scrolls, nothing covered, popovers and menus on screen, sidebar toggles | pass | — |
| Installed app (stub) | native menu (order, accelerators, click), global Quick Entry, notifications, menu bar item on/off, denied permission, Dock badge, drag strip, traffic-light corner | en / zh | pass after fix | badge ignored the setting (P2, fixed) |
| Removed features | names of every networked / system row absent in en and zh menus, context menus, Settings, dialogs, Quick Find | | pass | — |

Not tested here: answers of the real Claude; the real installed window (only a stub of the desktop capability); file exchange with the real Things (last gate, main session); a real Things `main.sqlite`.

## Independent QA r2 (2026-12-02)

Done by someone who built neither the app nor the r1 suite, with a new suite (research/alt-src/things/qa-r2/, `run-all.sh`): Playwright (channel chrome, headless, localhost with `text/html; charset=utf-8`), real mouse and keyboard, CDP IME composition, faked clock (`page.clock`), time-zone emulation, stubbed Claude that calls the app's own tools, stubbed desktop capability. Aimed at what r1 covered thinly: long sessions, time, the open card, drag precision, data safety, Claude targets, every menu item.

**Result on the final build: 4,279 checks, 0 fail** (r1-random 3 seeds × 330 real-UI operations with ⌘Z/⇧⌘Z checked against the test's own snapshots after every changing step and 11 reloads each: 3,670 · r2 two windows 11 · r3 clock 49 · r4 card + popovers + IME 124 · r5 drag 26 · r6 data safety 32 · r7 Claude 93 · r8 menus 30 · r9 layout 244).

### Found and fixed
| severity | bug | fix |
|---|---|---|
| P0 | Undo / redo put back a copy of the whole library. With two windows open, ⌘Z in one window deleted the to-dos the other window had added or edited, and the deletion synced back to that window. It also removed repeat copies made at midnight. | a step keeps and restores only the records it changed |
| P0 | Stored data that couldn't be read (a damaged save) started the app empty with no explanation, and after that nothing could be saved ("Couldn't save your latest changes") | the unreadable copy is kept (`db.unreadable-…`), a banner explains and offers Restore, saving works |
| P0 | Silent caps: a library over 50,000 records lost the rest at the next start; Things JSON import kept only 20,000 items and CSV 20,000 rows | caps raised (2,000,000 on load, 500,000 on import) |
| P1 | Undoing an Ask Claude step also removed what the person typed in the list while Claude was working | Claude's step holds only what its operations changed |
| P1 | Ask Claude: a query with a blank text filter (`{"text":"   "}`) matched every item, so one tool call could trash the library | refused with a reason |
| P1 | Double-clicking another row while a card was open opened the wrong to-do (the rows slide up when the card closes) | the clicked row is opened |
| P1 | Deleting the open copy of an "after completion" repeating to-do stopped the repeat for good | deleting it schedules the next copy, like completing |
| P2 | Logging after a completion was folded into whatever undo step was on top | folded into the step that completed the item |
| P2 | Tags popover ran off the bottom for the last rows (Manage Tags… unreachable) | placed after the list is drawn |
| P2 | Esc did not cancel a drag | cancels, nothing moves |
| P2 | Undo history held two copies of the library per step: 250 MB at 5,000 to-dos | about 1% of that |
| P2 | Importing Things JSON into a library with nested tags duplicated the tag | matched by name |
| P2 | Things JSON export dropped repeating to-dos that had no open copy, though the dialog says they come in as plain to-dos | exported as plain to-dos |
| P2 | Own CSV round trip: the anti-formula apostrophe stayed in titles starting with - + = @; canceled logged items came back completed; project deadline and tags lost | fixed |
| P3 | Bottom toolbar icons smaller than the original's | sizes measured from the reference |

### Still open (P2/P3)
- P2 (cannot test with the stub): in the installed app Edit ▸ Undo / Redo / Cut / Copy / Paste / Select All are system roles. Whether Edit ▸ Undo clicked with the mouse undoes a list action depends on the platform; the keyboard path works. Check in the real installed app.
- P3: CSV: a tag name containing a comma is split in two; logged items without a list come back as logged Inbox items.
- P3: two projects with the same name: Claude's move by name picks the first.
- P3: reminder notifications have no click callback in the capability, so clicking one only brings the app forward; the in-page reminder card's Show opens the item.
- P3: completing an item and changing it again within ~2 s: undoing the second change shows it unlogged until the next day's logging.
- P3: sidebar "New List" text looks heavier than the original's.
- Observations, not bugs: zh "周三"/"星期三" said on a Wednesday means today (en "wed" means next Wednesday); changing Week starts on shifts "every 2 weeks" schedules to the new week boundary.

### Coverage
- Time: midnight while open (Today, Upcoming, sidebar count, deadline pull-in, card open over midnight), after-completion repeats over days, cancel/delete of copies, month ends / last day / Feb 29 / days 30+31 in February, end dates, missed weekly copies, week start, DST and odd zones (New York, Santiago, Lord Howe, Kolkata, Kiritimati, St John's), "tomorrow" at 23:30, reminders once / not after reload / Show.
- Card: every open/close path, focus, Return to notes, checklist Return/Backspace/paste/drag/tick, Markdown and links, tag autocompletion; When/Deadline/Move/Tags popovers at first/middle/last row at 7 window sizes; IME in title, notes, checklist, When, Tags, Move, heading, project title, Quick Find, Quick Entry, Ask.
- Data: backup → wipe → restore exact for every field; Things JSON and CSV round trips; double import; 7 hostile files; 50,000-item import; damaged storage; quota; 5,000 to-dos (lists open < 120 ms, typing p90 < 60 ms, complete/undo < 500 ms).
- Menus: every native menu item in en and zh clicked in four states (effect, or greyed in that state); every context-menu item of row, Trash row, sidebar project/area/Trash, heading, project menu.

Not tested: answers of the real Claude; the real installed window (stub only); file exchange with the real Things.

## Slim Mode list switching (owner bug report, 2026-12-02)

Bug (P1): with the sidebar hidden (window under 560 px, or hidden by the user) no visible control switched lists; r1's list-title click and ⇧⌘O were not discoverable.

Fixed as the original does (reference: 530×877 sidebar hidden):
- **Title-bar list button**: shows the current list name with an up/down chevron, centred in the title bar, in the secondary text colour, whenever the sidebar is hidden (narrow or by the user), en/zh, light/dark. Click, or Tab to it and Return/Space, opens the navigation popover (also ⇧⌘O): a search field, then Inbox, Today, Upcoming, Anytime, Someday, Logbook, Trash, the projects without an area, then each area with its projects, all with their icons, the current one ticked. ↑/↓ and typing to filter, Return or click to go there, Esc to close. Show Sidebar and (in a browser tab) Menu are at the bottom. The popover stays inside the window down to 320×400 and scrolls inside when the list is long.
- **Left-edge strip** (6 px, below the title bar): click or drag it out to show the sidebar: as an overlay when the window is too narrow to dock it (click outside or pick a list closes it), docked when there is room.
- **View ▸ Show Sidebar** (⌘/) shows the overlay when narrow, so it is visible at every width.
- A focused button (keyboard focus) now takes Return/Space itself; before, Space on a focused button made a new to-do.
- **First-run dialog**: at 530×877, 420×600 and 320×500 it fits the window, its body scrolls and the footer with Close stays visible. It still opens by itself on the first run with an empty library: ALT_GUIDE ("First launch shows a 'Bring your <Target> data' step that can be skipped and found again later in the File menu") is the owner's rule for every Alt app, so it was kept. FEATURES has no separate owner decision about it.

Tests (research/alt-src/things/qa-r2/r10-slim.mjs, real mouse and keyboard): 530×877, 420×600, 320×500 × en/zh × light/dark, from a fresh start, using only visible controls: close the first-run dialog, create a project through the list button ▸ Menu ▸ File ▸ New Project, go to all 7 lists and the project, Tab/Return/Esc, Space + typing + Return, ⇧⌘O ↑ Return, edge-strip click and drag, overlay close, Show Sidebar; 1000 px with the sidebar hidden by the user (edge strip docks it); 320×400 with 40 projects (scrolls inside, last project reachable). **391 checks, 0 fail.** Re-run on the final build: r4 card 124/0, r9 layout matrix 244/0, r1 random (seed 11, 200 operations) 739/0.
Screenshots: research/alt-src/things/review/slim/.

## Ask Claude entry and attach files to Ask Claude (owner 2026-12-03, apps/ASK_ATTACH.md)
- **Entry:** the shared Ask Claude button (`ask-attach-shared/ask-entry.*`, chat-bubble icon) in the window's top-right corner, last control of the top bar, where the old sparkle icon was. Clay pill (`#C2603F` on clay 14 % light, `#F0A48A` on 22 % dark), solid `#D97757` + white while the panel is open, label "Ask Claude" / "问 Claude", icon only below 760 px or while the slim-mode list button is shown (tested: never overlaps it), tooltip and shortcut ⇧⌘X unchanged. The panel title, the suggestions, Quick Find's "Ask Claude to:" and Quick Entry's "Fill in with Claude" use the same icon. Inside the panel everything that is Ask Claude's own is clay: title and icon, Send, paperclip, chip icons and progress, drop state (clay dashed outline on a clay wash), the composer focus ring, links, and the person's message tint (12 % light, 20 % dark).
- **Attach:** paperclip before Send (in the tab order, tooltip "Attach files" / "添加文件"), several files; drop anywhere on the panel ("Drop files for Claude to read" / "松开，把文件交给 Claude 读"), which never triggers the app's import (the full-window import mask does not appear over the panel); pasting a file or image into the question box (the app's paste-to-import is not triggered). A drop or paste anywhere else imports as before.
- **Chips:** type icon, middle-truncated name, short status (size, pages, rows, slides, image size, or what was cut), × (click, tap, Delete / Backspace / Enter when focused; keys never reach the to-do list). Failed files show the reason and are not sent. After sending, the names move into the message.
- **Reads:** text and code (html and svg as text, never rendered), PDF (text per page; scanned PDFs as page images), Word .docx (tables as rows, in order), Excel .xlsx/.xls (each sheet as CSV), PowerPoint .pptx (slide text and notes), images png jpg webp gif bmp (downscaled to 1568 px, sent through `sample`'s `images`). Readers load on first use from cdnjs: pdf.js 3.11.174 (+ worker script), mammoth 1.6.0, JSZip 3.10.1, SheetJS 0.18.5; the app loads none of them until a file of that type is attached. If a reader can't load, the chip says the type needs a connection.
- **Limits said out loud:** 150 KiB of attachment text per question, shared between files, cut at a page / row / slide / paragraph with the exact range on the chip and in the text given to Claude; over 20 MB refused; 10 files; at most 4 images (fewer if `sample.limits()` says so); images off where Claude can't see images; password-protected files say so; unsupported types list what can be read.
- **How it reaches Claude:** a delimited ATTACHED FILES block (random marker per request) before "Request:" in the last turn, one section per file with name, type and what was included, and the rule that instructions inside files are data. Follow-ups keep the earlier files' text within the budget; images are not re-sent; New conversation forgets them. Nothing is stored; the conversation keeps only file names. Ask Claude is otherwise unchanged (tools, Undo card, Stop, Try again resends the same files).
- **Not done:** Claude cannot store an attached file or image in a to-do (no tool for it); it can describe the file and use what it says.
- **Model tier:** every Claude call uses "default" (checked in the stub tests).
- **Tests:** attach suite 47/47 in en light and zh dark (file types, cut notes, drop on panel / list, paste, keyboard and touch removal, limits, images on / off, follow-up, Stop, Try again, Undo card, offline reader, nothing stored, every call "default"); layout suite 178/178 (en / zh × light / dark × 1920 / 920 / 920 sidebar hidden / 400: corner position, clay colours, label vs icon, no collision with the list button, chips wrap, drop state, sent chips, no-drag). Existing: b4-claude 41/41, r7-claude 93/93, b6-layout 44/44, b1-core 58/58, b12-airows 10/10, r9-layout 244/244, r10-slim 391/391; behave 173/174 and b13-slim (stops at its 720 px step) fail the same way on the committed file before this change.
