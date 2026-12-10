# MPH, My Personal Hub

Read this before changing anything. It is the brief for every upgrade.

## What MPH is

A personal app for Yotham, used on an M1 Mac and an iPhone. It brings projects, tasks, weekly goals, learning and an HTML document reader into one place. It is installed from the browser as a home screen app (no App Store, no build step). Running cost must stay at zero.

## How it is built

* Plain HTML, CSS and JavaScript modules. No framework and no build step, so any file can be edited and pushed directly.
* Hosting: GitHub Pages from the `main` branch root.
* Data: Supabase project `ibudcfsqsxjgxmngwrhk` (free tier), login by email and password.
  * `mph_state`: one row per person, `data` holds the whole workspace as JSON, `rev` is a revision number used so two devices never silently overwrite each other.
  * `mph_doc_state`: saved progress for each uploaded HTML document (`doc_id`, `data`).
  * Storage bucket `mph-files` (private): uploaded HTML files at `<user id>/<doc id>.html`.
  * Row level security on all of it: each person reads and writes only their own rows and folder.
  * The old Work Portfolio table `portfolio` is read only from MPH (Settings, Data, Import).

## Files

* `index.html` app entry, `manifest.webmanifest` and `sw.js` make it installable and open offline.
* `css/app.css` all styling and design tokens (dark and light themes). Everything is inside `@layer app` so a web book's own styles always win inside the book; the few rules after the layer reach into books on purpose (ribbons, flash).
* `js/core.js` helpers: dates, ids, icons, project tree logic, statuses.
* `js/store.js` login, workspace state, undo and redo, saving, syncing, document files.
* `js/views.js` Home, Projects, Library uploads, Settings, the shell (menu) and login, as functions returning markup.
* `js/plan.js` the Plan page (month focus `mgoals[YYYY-MM]`, Big 3 `goals[week]`, tasks, days, review `review[week]`), the Home widgets Today, Calendar and Notes, task menus and drag and drop. Tasks: `{id, x, d (day or empty), wk (week key when planned for the week without a day), star, done, at, src (project item id)}`.
* `js/reader.js` the HTML reader: injects a small script into each document (storage and position bridge), bookmarks, highlights, contents, search, text size. Talks to the document only by postMessage.
* `js/content.js` unlocks private content (courses, books) with the key from `mph_keys`, caches it, and stores course and book progress through `mph_doc_state` (keys `lang:<id>`, `book:<id>`).
* `js/lang.js` Languages: course catalog, the Course (lessons that teach, in order), flashcards with spaced repetition (read, listen, recall, grammar), dialogs with device speech or recorded clips, listening drills, grammar, words, and Progress (completion, hard words, mistakes to repeat, export). Progress is kept in `lang:<id>` with `cards`, `dlg`, `ex`, `les` (lesson id: done, score, of, note, at) and `miss` (question key: n, ok, at).
* `js/book.js` the book reader for everything in the Library: contents, bookmarks (ribbons), resume to the paragraph, highlights, search. Two kinds of book: study books built from data (Corporate Management) and web books (see below). Also the Library shelf and the Home "Continue reading" list.
* `js/webrun.js` runs a web book: the document keeps its own design and interactive tools, inside one element MPH keeps alive. Its script runs in a sandbox (`with` scope): document queries stay inside the book, its storage is saved in the book progress (`ls`, synced), in-book links scroll the book, timers and key presses pause when the book is off screen.
* `tools/webbook.py` converts a self contained HTML document into a web book: scopes its CSS to `.wb-<id>`, hides its own navigation chrome, keeps its script, extracts section text for search.
* `content/*.bin` private content, locked with AES-256-GCM. `content/_sources.bin` is the locked source material.
* `tools/build_content.py` builds and locks content; `tools/unpack_sources.py` unlocks the sources.
* `js/app.js` routing, the action handlers (`A` for clicks, `C` for field changes), dialogs, menus and the reader.
* `js/supabase.js` the Supabase client library (v2.45.4), kept local. `js/vendor/three.min.js` three.js r147 plus GLTFLoader for the 3D models in web books.
* `tools/standalone.py` builds `dist/MPH-standalone.html`, the whole app in one file that opens by double click (no server) and still signs in to Supabase. Run it on every release: `python3 tools/standalone.py <path to esbuild>` (`npm i esbuild` anywhere). Settings links to it.
* Daily copies: `snapshot()` in store.js saves the workspace once a day to `mph_doc_state` as `snap:YYYY-MM-DD` and keeps 30. Settings, Data, Earlier versions restores one (undoable).
* `RECOVERY.md` how to get everything back if this chat, the website or a device is lost.
* Reminders and notifications: `js/remind.js` (when each reminder rings, time zone aware; no imports so the server can use the same file), `js/notify.js` (turn push on per device, the in app ring every 20 seconds, the Settings test). Workspace keeps `reminders: [{id, x, at (ms), rep ('' daily weekdays weekly monthly), done, t (task id)}]` and `notify: {morning, brief}`. The server is the Supabase Edge Function `mph-remind` (source in `supabase/functions/mph-remind`, with a copy of `js/remind.js`; deploy with verify_jwt off), run every minute by pg_cron job `mph-remind`. Tables: `mph_push` (one row per device subscription, RLS own) and `mph_push_sent` (what was sent, for no duplicates). The Web Push signing key: public in `notify.js` and the function, private in the database vault as `mph_vapid_private` (read only by the server through `mph_vapid_private()`). When `js/remind.js` changes, copy it into the function folder and redeploy.

## Rules for changes

* Every change to the workspace goes through `mutate(fn, key)` so it can be undone. Use `touch(fn)` only for things that should not be undoable (for example "last opened").
* Click actions use `data-act="name"` and live in `A`; field changes use `data-chg="name"` and live in `C`; Enter in a field uses `data-enter="name"`.
* Home (since 1.0, laid out like Yotham's Mansen Workspace mockup): the black greeting card (`h-hero g`, name and motto from the profile), four figure tiles (`h-tiles`), the mind map card (`mindmapCard()`), then Today and Projects pulse beside the glass calendar and the week's reminders. Do not add more without Yotham asking. `WIDGETS` and `W` remain for the old widgets.
* Mind map (`js/mindmap.js`, since 1.0.1): a work breakdown tree of `state.areas` that opens one level per tap (Yotham's wish: nothing below a node shows until it is tapped). The centre circle says Mind map; tapping it opens the topics, split left and right by height; tapping a node opens its children further out (siblings close, accordion), tapping it again closes it. `MM.open` (screen state only) holds what is open, `MM.fresh` animates newly shown nodes, `MM.focus` makes `mmAfter()` glide to the opened node. Branch colour is `a.c`; colours without `a.c` take unused palette colours. The goal text `state.mapGoal` is edited in the panel. It has no data of its own, so it and Projects are always the same tree. Its actions (`MA`, `MC`) are merged into `A` and `C`. `mmAfter()` centres the canvas on phones. The plan map Yotham sent (mansen-plan-map.html: goal, five departments, workstreams, work packages, milestones) is locked as `content/planmap.bin` and merged into Projects by the Bring in your plan map button (`state.mapSeed` set once done).
* Calendar (`HW.calendar` in plan.js): a CSS driven analog clock (`clock()`, hands turn from negative animation delays, words refresh every 20 seconds) above the month.
* The item drawer is a history step (`drPush()`), so Back and the phone's back gesture close it.
* New screens: add a view function, a route in `render()` and an entry in `NAV` (and `TABS` for the iPhone tab bar, five at most). The top bar Back button (`goBack`) returns to the previous screen and falls back to `parentOf()`; extend `parentOf()` for nested routes.
* Never use a minus sign or dash as an icon for delete; use `trash`.
* Projects rows show no priority number and Plan tasks no priority mark (Yotham removed them in 1.1.0); priority is still set in the item drawer.
* Bump `CONFIG.version`, every `?v=` query (index.html, the imports in js files, sw.js) and the cache name in `sw.js` on every release so devices pick up the new version. Add a line to `CHANGELOG.md`. Rebuild `dist/MPH-standalone.html`.

## Private content workflow (how Yotham's documents get into MPH)

Yotham does not upload documents in the app for courses and books. He sends them to Claude, and Claude integrates them:

0. The Oromo voice cache `om_l1_audio.json` is not packed; if espeak-ng is missing, rebuild it from `om-l1-audio.bin` (its `clips`) before building, or the index loses the Oromo audio.
1. Get the key: run SQL `select content_key from mph_keys` on Supabase project `ibudcfsqsxjgxmngwrhk`. Never write the key into the repository or any public file.
2. Unlock the existing sources: `MPH_KEY=<key> python3 tools/unpack_sources.py /tmp/mph-src`.
3. Add or convert the new material into that folder (study book data as JSON, language levels as the text formats used for HSK 3: words `h|p|pos|m|topic|ex|exp|exe`, dialogs and passages with `# 中文|English` headings and `?question|English|opt;opt;opt;opt|answer`, grammar `# title|pattern|meaning|how|mistake`).
4. Extend `build_content.py` if a new course or book is added (catalog entry in `index`), then run `MPH_KEY=<key> python3 tools/build_content.py /tmp/mph-src`. Bump the item's `v` when its content changes.
5. Commit only the `.bin` files and code. Never commit the unlocked sources.

Library documents (finished HTML documents with their own design, like the Coffee manual, the Dahua proposal, the Integration Atlas `integration.html` and the Smart City explanation `smartcity.html`, built by `smartcity()`; the Incoterms and Payment book `incoterms.html` (`incoterms()`, International Business topic one: the stage animator `pos()`/`R` rules, flows `Flow` for L/C and collections, search text cut from its script data) the Skill Atlas `skills.html` (`skills()`, generated by `gen_skills.py` in the sources folder from its skill data; edit the data there and rerun it, then build) and the branding book `branding.html` (`branding()`, warm paper pages, tone `light`); its glossary words are `<span class="gl" data-g="key">` with definitions in `G` in its script, and its Present mode puts the class `present` on the book host): save the file into the sources folder as `<id>.html`, add a small function next to `coffee()` and `dahua()` in `build_content.py` (title, subtitle, the selector of its sections, how to read each section's title, and the selectors of the document's own navigation to hide), add it to `books` in the index with `kind: 'web'` and a `tone` for its cover (`green`, `coffee`, `light`), then build. Test it in Playwright on desktop and phone sizes: bookmarks, resume, contents, search, and its interactive tools.

Library courses in five levels (series): each subject is one file `sr_<id>.py` in the sources folder, written with the helpers in `sr_lib.py` (`ch()` for chapters, `g()` glossary, `case()`, `sim()`, `ex()`, `tpl()`). The file defines `SERIES` (title, tone, mark, scope, the five levels with `book` ids, `locked` and `unlock`) and one dict per open level, `L1`, `L2` and so on. `all_series()` in `build_content.py` finds the files and builds `book-<id>-<n>.bin` for every open level that has an `L<n>`. To open a new level: write `L<n>`, remove `locked` from that level, add its bin to `SHELL` in `sw.js`, build. Open now: International Business, Project Management, Finance, IT, AI and Security, levels 1 and 2. Diagrams for study books are drawn in Python with `diagram()`, `rings()`, `bars()` and `steps()` in `sr_lib.py` (SVG in Mansen colours that follow the theme). Every level must go deeper than the one before, with case studies and exercises; level 5 is expert.

Progress sync: book and course progress is merged between devices (`mergeProg` in core.js): lists with ids are joined, removals are kept in `gone`, entries with a time (`at`, `seen`) keep the newest. Give anything new that is saved in progress an `id` and an `at` so it merges correctly.

Content is private: the repository is public, so anything unencrypted in it is public. Locked files are unreadable without the key, which only Yotham's login can read.

Language courses: each level can have `<prefix>_lessons.txt` (format documented in `lessons_of()` in build_content.py: `@ id|title|English|unit|minutes`, then `goal`, `h`, `p`, `say`, `table`/`tr`, `tip`, `culture`, `mistake`, `words`, `grammar`, `dialog`, `passage`, `practice`, `task`, `check`, `watch`). `*word*` marks the language being learned and becomes tappable for sound. Watch links must be YouTube; `q:` makes a search link. German A1 has 16 lessons, Afaan Oromo Level 1 has 10. Bump the level `v` when lessons change.

Afaan Oromo sound: no phone or Mac has an Oromo voice, so the build makes mp3 clips with espeak-ng (voice `om`) and ffmpeg (`apt-get install espeak-ng`), cached in the sources folder as `om_l1_audio.json` (not packed, regenerated when missing) and locked as `om-l1-audio.bin`. The level's `audio` in the index makes lang.js play clips instead of device speech.

Languages: German A1 open (A2, B1 locked), Afaan Oromo Level 1 open (Level 2 locked), both written as text files `de_a1_*.txt`, `om_l1_*.txt` and built by `textlevel()`. A language's `ui` in the index sets labels, voice and `noaudio` (Afaan Oromo has no device voice).

Chinese (since 1.1.0) is its own app inside Languages: `js/zh.js` (data, spaced repetition, voice, Hanzi Writer, the building `FLOORS`, the view) and `js/zhpages.js` (pages, rounds, actions `ZA`, merged into `A`). Route `#/lang/zh/<page>`. Standard HSK 2.0 (old six levels) only, never mixed with HSK 3.0. Data is built by `tools/zh_build.py` (called from `build_content.py`) from the open dataset drkameleon complete-hsk-vocabulary (old levels), CC-CEDICT style readings and Make Me a Hanzi (`dictionary.txt`, `graphics.txt`), downloaded into the sources folder `_zhcache` (not packed), plus Yotham's own sources: `zh_ex_123.txt`, `zh_ex_4a/b/c.txt` (original example sentences `word|sentence|English`) and `zh_radicals.txt` (100 radical lessons `r|variants|pinyin|meaning|story`). Output: `zh-core.bin` (words, characters, lessons, texts, strokes; `coreV` in the index) and `zh-strokes.bin` (stroke graphics; `strokesV`). Bump those when the data changes. Hanzi Writer 3.5.0 is loaded from jsDelivr on first use and cached in Cache Storage `mph-zh-lib`. Progress key `zh2`: `cards` (`track|id`: n, g, iv, ef, err, due (day number), last, h, hard, at), `intro` (day: five HSK 4 ids, done), `log`, `core`, `yt`, `rad`, `quiz`, `wfin`, `ex`, `saved` (bookmarked sentences `{id: 's:'+text, h, p, e, f, at}`, removals in `gone`). The voice choice is per device in localStorage `mph:zhvoice` (page `#/lang/zh/voice`). Rules: Red resets and goes to Hard Words, Yellow is a small step, Green grows the interval; mastered needs four Greens in a row and an interval of 21 days. To open a locked room (HSK 4 reading, HSK 5), change its state in `FLOORS`.

## Design rules (from Yotham, always apply)

* Since 1.0 the light theme is Glass (the default): frosted translucent panels (`backdrop-filter`, white edge, soft shadow) on a soft blue grey gradient, radius 22 to 30 px, pill buttons, sentence case headings in Montserrat 800 with tight tracking, a floating glass sidebar with the MPH wordmark (`logo()` in views.js: heavy MPH with the green square; Yotham asked for MPH, not the Mansen logo) as its largest element. All of it is in the `@layer glass` block at the end of app.css, scoped to `[data-theme="light"]` where it changes the base look. Black theme stays as before.

* Mansen visual identity: Jet Black `#000000` dominant, Dark Green `#39B44A` as accent only, White, Dark Grey `#333333`, Light Grey `#E6E6E6`. Deep green `#1B6E27` for the gradient end and almost done.
* Headings: Power Grotesk when installed on the device, otherwise Montserrat 800 to 900, uppercase, tight tracking. Body: Montserrat.
* Never green text on black at small sizes. Green marks, points and highlights.
* No dashes used as decoration or punctuation in interface text, and no horizontal rules or divider lines for decoration. Separate with space and type instead.
* Premium, clean, uncluttered, generous negative space. Unique and consistent.
* Status colours are Yotham's own five: Next grey, In Progress blue, Revision red, Almost Done deep green, Done green.

## MPH Presenter (separate app in `presenter/`, since 5 December 2026)

A second, independent app for presenting: Yotham's HTML presentations, interactive documents and PDFs on any device, with the phone as the remote for a big screen. Hosted at yothamwolde2-dev.github.io/mph/presenter/ (its own manifest, icon and service worker, scope `presenter/`; MPH's sw.js skips that folder). It does NOT use the MPH Supabase project: Yotham chose a separate Supabase account for it, and every person (friends too) connects their own project on first run (Project URL and anon or publishable key, stored in localStorage `mphp:cfg`, or fixed in `presenter/config.js`). Friends get the zip and host their own copy (Netlify Drop or GitHub Pages).

* `presenter/js/cloud.js` Supabase: auth, table `pr_docs` (title, kind html|deck|pdf, path, size, slides, notes jsonb per slide index, opened_at), private bucket `presenter` with a folder per user id, offline copies in Cache Storage `mphp-docs-v1`. `probe()` explains connection problems in plain words.
* `presenter/js/player.js` one controller for every document: MPH decks through `window.MPHDeck`, Reveal.js, other HTML by sections or by screen, PDF through vendored pdf.js 3.11.174 legacy (`js/vendor`, loaded on first PDF). HTML runs in a srcdoc iframe (same origin) with `window.MPH_HOST=1` injected so the deck hides its own controls.
* `presenter/js/app.js` library (upload, drag and drop, open without saving, rename, download, delete), viewer (dock bottom right: counter, Script, Remote, Full screen; script panel with per slide editing saved to `notes`), remote mode (big left and right arrows, script in the middle, Full screen and Grid, timer, target picker), screen mode `#/screen`. Devices find each other with Supabase Realtime presence on the private channel `mphp-<user id>` (falls back to `mphp-<user id>-open` if private fails); commands go by broadcast (`open`, `go`, `full`) to one device id. Device id is per window (sessionStorage), the name is per device (`mphp:name`).
* `presenter/kit/mph-deck.js` the MPH DECK KIT: the engine pasted into every presentation (body `.mph-deck`, `data-mode` slides 1920x1080 or document, `section.slide` with `data-title`, `aside.notes` script, `.step` build ups, `.is-active`). Standalone it draws Script and Remote buttons, remote mode, grid and full screen; hosted it only exposes `MPHDeck` (go, next, prev, slides, steps, on, grid).
* `presenter/kit/prompt.src.md` the Claude prompt Yotham gives Claude so every deck follows the standard (his design rules: no dashes, no decorative lines, no italics, one body size). `presenter/kit/welcome.src.html` the built in tour.
* `presenter/setup.sql` the Supabase setup (table, bucket, storage and realtime policies; safe to rerun; verified on 5 Dec 2026 in a rolled back transaction).
* `presenter/tools/guide.src.html` the setup guide for every device and Supabase; `python3 presenter/tools/build.py [zip]` builds `guide.html` (with the SQL), `kit/welcome.html`, the prompt, and the friends zip (Start here.html, Supabase setup.sql, Claude prompt, Example presentation, MPH Presenter app folder).
* Release: bump `VERSION` in app.js, every `?v=` in presenter/index.html, js imports and sw.js, and `V` in presenter/sw.js; rebuild with build.py.

## Roadmap

1. Foundation (0.1): Home, Projects, Tasks, Week, Learning, Library with HTML reader, Settings, undo and redo, sync. Done.
2. Planner: reminders with notifications on iPhone and Mac (0.8.3, done). Still to do: recurring tasks, Trash with restore.
3. Reports (0.3): weekly and monthly report for the boss as a designed PDF, choose scope and add comments.
4. Learning (0.2, done): native Languages app (Chinese HSK 2 and 3) and native study book reader (Corporate Management Book 1), private locked content, offline.
5. Plan (0.4, done): Plan page with month, week and day cascade, Home calendar and notes, lighter Projects with priority badges and add to tasks.
6. Library (0.3, done): Library shelf with covers, Coffee manual and Dahua proposal as web books, bookmarks and resume synced and merged between Mac and iPhone, automatic updates.
7. Languages (0.8, done): Course tabs for German A1 and Afaan Oromo Level 1, Oromo voice, Progress with hard words, mistakes and export. Next for Learning: HSK 4 and 5 when unlocked, German A2, Afaan Oromo Level 2 (future and progressive, object pronouns, plural adjectives), lessons for Chinese HSK 2 and 3, the Financial Engineering roadmap (Linear Algebra and Python first, exercises for every video) and an interactive AI course.
10. Dahua book 0.9 (done): products are 3D models (`D3` studio in dahua.html, three.js r147 vendored at `js/vendor/three.min.js`, loaded on demand from `window.MPH_THREE_SRC` or that path; the standalone file inlines it). Since 0.9.4 the book shows Dahua's own photos and no 3D (`USE3D=false`): Yotham did not like the drawn models (0.9.0, 0.9.3) nor wanted to pursue AI models (0.9.2). `PHOTOS` holds each product's photos as cropped JPEG data inside the locked book (made from Dahua's PNGs by cropping to the product, 640 px); cards copy Dahua's site hover (light grey card, image scale 1.2 over 0.3 s, a View pill that fills green); the product window is a photo gallery (`spinView()`/`initSpin()` now build the gallery). The 3D code (`B`, `MOD`, `GLB`) stays dormant. three.min.js in vendor is r147 with GLTFLoader appended. New chapters `#install`, `#cbdv` (City Brain and DataV) and `#world` (globe from a land dot mask). In the book's script, keep a reference to every IntersectionObserver (`VIS`), or the browser can drop it. Public sources do not show a ready made Dahua to City Brain or DataV connector; present integration as integrator built (GB/T 28181, DSS interfaces plus middleware, Alibaba IoT and Link Visual).
9. Library series (0.6 and 0.7, done): six subjects in five levels, levels 1 and 2 written; levels 3 to 5 next. Dahua product photos are loaded from Dahua's site (material.dahuasecurity.com) and listed in `PHOTOS` in dahua.html as a list of angles per product (`PHOTO_OF` names the model when a range shows one model); `spinView()` and `initSpin()` turn through the angles as a 360. Product pages on the newer lowercase URL scheme list every angle under Download, Images. ITC237 shows the ITC215 photo (same family, labelled). Dahua's site search works with short keywords (search?keyword=ITC215).
8. Later: per item records in the database for live merging between devices, uploading the Power Grotesk font, search across everything.
