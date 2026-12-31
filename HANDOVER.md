# MPH handover

Written on 31 December 2026 for the next assistant working on MPH (My Personal Hub) for Yotham. Read this first, then `CLAUDE.md` (the technical brief and rules for every change), then `CHANGELOG.md`. Everything here is in plain words so you can continue without asking Yotham.

Yotham is not a programmer. He uses an M1 Mac and an iPhone, lives in Addis Ababa (UTC+3), and talks to Claude often by voice. Explain things to him as numbered points. Never ask him to paste a password or key into a chat.

A note on names: a few names below (the GitHub account, file names, database names) contain a dash because that is how they are spelled. Everything else follows Yotham's rule of no dashes.

## 1. Repository, owner and branch

* Repository: `yothamwolde2-dev/mph`
* Owner: the GitHub account `yothamwolde2-dev`
* Newest version: branch `main`. There are no other working branches. The newest release is 1.3.0 (31 December 2026).
* The repository is public, on purpose (see section 2).

## 2. Privacy and secrets

* The repository is public because GitHub Pages on a free GitHub account only publishes public repositories. Making it private would switch off the website unless the account is upgraded to a paid GitHub plan.
* Nothing private is readable in it. All of Yotham's books, courses and source material are locked (AES 256 GCM) in `content/*.bin`. Unlocked source files are never committed (`.gitignore` blocks `*.txt` and the sources folder is always kept outside the repository).
* The content key that unlocks them is stored only in the Supabase table `mph_keys`, readable only by Yotham's login. Get it with the SQL `select content_key from mph_keys` on Supabase project `ibudcfsqsxjgxmngwrhk` and use it only as the environment value `MPH_KEY` in commands. Never write it into any file in the repository.
* Checked on 31 December 2026: the key does not appear in any file or in any commit in the history. No passwords, tokens or private keys are in the repository.
* Two values in the code look like keys but are meant to be public: the Supabase publishable key in `js/store.js` (safe because every table has row level security) and the Web Push public key in `js/notify.js`. The matching private push key is in the Supabase vault, not in the repository.

## 3. What MPH is built with and how the files are organised

Plain HTML, CSS and JavaScript modules. No framework and no build step: edit a file, commit, push, and the website updates.

* `index.html` the app page. `manifest.webmanifest` and `sw.js` make it installable and let it open offline.
* `css/app.css` all the styling. The light theme is called Glass and is the default.
* `js/` the app itself, one file per area:
  * `app.js` routing (which page shows for which address) and all button actions.
  * `views.js` the menu, Settings and the login screen.
  * `study.js` the Today and Notebook pages.
  * `lang.js` Learning and the German and Afaan Oromo courses.
  * `zh.js` and `zhpages.js` the Chinese app.
  * `book.js`, `webrun.js`, `reader.js` the Library and the book reader.
  * `content.js` unlocks and caches the locked content and saves course and book progress.
  * `store.js` login, saving, syncing between devices, undo and redo, daily copies.
  * `core.js` shared helpers and icons. `notify.js` and `remind.js` reminders and push notifications.
  * `plan.js` and `mindmap.js` the old Plan, Projects and mind map pages (hidden since 1.2, kept).
* `content/` the locked books and courses (`.bin` files) and `content/_sources.bin`, the locked copy of every source file used to build them.
* `tools/` Python tools: `build_content.py` builds and locks content, `unpack_sources.py` unlocks the sources, `zh_build.py` builds the Chinese data, `webbook.py` turns an HTML document into a Library book, `standalone.py` builds the one file copy of the app. `tools/test/` holds the Playwright test setup (see section 9).
* `dist/MPH-standalone.html` the whole app in one file that opens by double click.
* `supabase/functions/mph-remind/` the small server that sends reminder notifications.
* `presenter/` a separate app, MPH Presenter, for showing presentations with the phone as a remote. It has its own Supabase account and is described at the end of `CLAUDE.md`.
* `CLAUDE.md` the full technical brief and design rules. `CHANGELOG.md` every release. `RECOVERY.md` how to get everything back if something is lost.

## 4. How to open it on the Mac and the iPhone

It is hosted online with GitHub Pages at https://yothamwolde2-dev.github.io/mph/

* iPhone: open that address in Safari, tap Share, then Add to Home Screen. It then opens like an app.
* Mac: open the address in Safari and choose File, Add to Dock (in Chrome, use the install icon in the address bar).
* Sign in with Yotham's email and password (Supabase login).
* Offline: after the first visit it opens without internet. `dist/MPH-standalone.html` also works by double click.
* After every release devices pick up the new version when the app is closed fully and opened again. GitHub publishing usually takes under a minute, but on 30 December 2026 it sat in GitHub's queue for about an hour. Check with `gh run list -R yothamwolde2-dev/mph -L 1`.

## 5. Where the data is saved

In an online database, Supabase project `ibudcfsqsxjgxmngwrhk` (free plan), with a copy in each device's browser storage for offline use.

* `mph_state`: one row per person holding the whole workspace (old projects, tasks, plans, notes, reminders, profile) as JSON, with a revision number so two devices never overwrite each other.
* `mph_doc_state`: progress for each course and book (`lang:<id>`, `book:<id>`, Chinese progress `lang:zh2`), including bookmarks, highlights, flashcards, saved sentences and hard words. Also the daily copies of the workspace (rows named `snap:` plus the date, 30 kept).
* `mph_keys`: the content key. `mph_push` and `mph_push_sent`: notification devices and what was sent.
* Storage bucket `mph-files`: HTML files Yotham uploaded in the app himself.
* Nothing personal is saved in the repository.

## 6. Sections and features (version 1.2.0)

Since 1.2 MPH is a study app. The menu is Today, Learning, Library and Notebook, with Settings at the bottom.

1. Today: one plan for the day. Chinese first (reviews due and five new HSK 4 words, with the streak), then tiles for German and Afaan Oromo, then the book to continue reading.
2. Learning: the three languages.
   * Chinese: its own app (section 7).
   * German A1: 16 lessons, flashcards with spaced repetition, dialogues, listening, grammar, words and a Progress page. A2 and B1 are shown locked.
   * Afaan Oromo: Foundations and Level 1, both open (Level 1 has 400 words, five a day, 24 grammar points, readings and an exam that passes at 80%). Levels 2 to 4 are locked. It has no voice for now.
3. Library: only the Coffee manual is shown. Other books (Dahua proposal, Integration Atlas, Smart City, Incoterms, Skill Atlas, branding book, Corporate Management and the six study series) still exist in the locked content but are hidden on Yotham's request. They come back by adding their id to `SHELF` in `js/book.js`. The reader has contents, bookmarks, highlights, search, text size and resume to the paragraph, synced between devices.
4. Notebook: everything kept and everything still hard in one place: Chinese saved sentences with sound, Chinese hard words, hard words of each German and Afaan Oromo level, and bookmarks and highlights in books.
5. Settings: theme, profile, data (backup export and import, earlier daily versions), notifications, and the link to the one file copy.
6. Hidden since 1.2 (code and data kept, their addresses lead to Today): Home dashboard, Projects, Plan, mind map, calendar. Yotham uses other apps for these now. The reminder server still runs every minute.

## 7. How the Chinese section is built

* Standard: HSK 2.0, the old six levels, never mixed with HSK 3.0.
* Code: `js/zh.js` (data, spaced repetition, voice, stroke writing with Hanzi Writer, the level "building" `FLOORS`) and `js/zhpages.js` (the pages: today, vocab, reading, listening, writing, radicals, strokes, hard words, saved sentences, voice picker).
* Data: built by `tools/zh_build.py` (run by `build_content.py`) from open word lists and dictionaries plus Yotham's own source files, into `content/zh-core.bin` and `content/zh-strokes.bin`.
* Yotham's own Chinese source files (inside the locked sources):
  * `zh_ex_123.txt`, `zh_ex_4a.txt`, `zh_ex_4b.txt`, `zh_ex_4c.txt`: example sentences, one per line as `word|sentence|English`.
  * `zh_radicals.txt`: 100 radical lessons as `radical|variants|pinyin|meaning|story`.
* Hard words today are made automatically: a word rated Red in practice goes to Hard Words (saved in his progress in Supabase, not in a file) until it is answered right again.

### 小云练习 (Xiǎoyún liànxí), Practice with Xiao Yun (since 1.3.0)

Words from Yotham's conversation practice with Xiao Yun (his personal Claude) live in their own level, apart from the HSK lists, which stay unchanged. In the app it is the top floor of Levels in the Chinese app, with two rooms: Topics and Similar words. Each topic has Hard words, Mistakes and Phrases, a Practise round (the meaning first, he says it in Chinese, then reveals). Similar words shows sound alike words side by side with pinyin, tones and meaning, and has a Test my ear round. The hard words also show in the Notebook. The name is set once, in `PRACTICE` in `js/zh.js`, so it is easy to rename.

The source file is `zh_my_words.txt` in the sources folder (it travels locked inside `content/_sources.bin`, never committed unlocked). Lines starting with # are comments. Two kinds of line:

`topic|Name|汉字|pinyin` defines a topic, for example `topic|Restaurant|餐厅|cāntīng`. Topics show in the order of these lines.

`Name|section|characters|pinyin|meaning|note|hsk` adds an entry to a topic. `section` is `hard`, `mistake`, `phrase` or `similar`. Every line has exactly seven fields; leave a field empty, never drop it. Examples:

`Restaurant|hard|菜单|càidān|menu|Forgot this word when ordering, 31 Dec 2026|`

`Weather|mistake|今天下雨了。|Jīntiān xià yǔ le.|It rained today.|Said 今天下雨 without 了|`

For `similar` lines the Name column is the group: lines with the same group are shown side by side, and a word can be in its topic and in Similar words at the same time:

`超市 and 潮湿|similar|超市|chāoshì|supermarket|Tones 1 then 4: flat, then down|`

`hsk` is the HSK 2.0 level. Leave it empty: the build fills it from the HSK 2.0 list when the word is on it, and shows no tag when it is not. Write a number only to override it. Always write the pinyin with tone marks; the app shows pinyin with the characters everywhere.

After each practice, add his hard words, mistakes and similar words like this:

1. Unlock the sources (section 8, step 1) into a folder outside the repository.
2. Edit `zh_my_words.txt`. A new topic needs its `topic|` line first. Keep his rules: no dashes, plain notes in his words.
3. Run `MPH_KEY=<key> python3 tools/zh_mine.py <sources folder>`. It locks `content/zh-mine.bin`, points the Chinese entry of `content/index.bin` at the new version, and relocks `content/_sources.bin`. No full build is needed. (`build_content.py` also builds it.)
4. Release (see How to release a change). The new version number is what makes devices fetch the new index.

## 8. How a new document gets into the Library or Learning

Yotham does not upload these in the app. He gives the file to Claude and Claude adds it:

1. Get the key (section 2) and unlock the sources: `MPH_KEY=<key> python3 tools/unpack_sources.py <folder outside the repo>`.
2. A finished document with its own design (like the Coffee manual): one self contained `.html` file. Save it in the sources folder as `<id>.html`, add a small function next to `coffee()` in `tools/build_content.py` and an entry in `books` with `kind: 'web'`, and add its id to `SHELF` in `js/book.js` so it shows.
3. A study book: JSON data or a Python file written with the helpers in `sr_lib.py`.
4. A language level: text files in the formats documented in `CLAUDE.md` (words `h|p|pos|m|topic|ex|exp|exe`, dialogues and readings, grammar, lessons in `<prefix>_lessons.txt`). The Afaan Oromo course is written in `omc_bank.txt`, `omc_readings.txt`, `omc_grammar.txt` and `omc_foundations.py`, then converted with `omc_gen.py` and `omc_to_mph.py`.
5. Build: `MPH_KEY=<key> python3 tools/build_content.py <sources folder>`. The build relocks every bin, so afterwards restore the ones whose content did not change with `git checkout`.
6. Commit only the `.bin` files and code. Then release (section 11).

## 9. Is MPH connected to Claude or any AI?

No. The app itself does not call Claude or any other AI service. Claude is connected only as the builder: it works on the GitHub repository and uses the Supabase connector to read the content key and check the database. The new assistant needs:

* GitHub access to `yothamwolde2-dev/mph` with permission to push.
* The Supabase connector signed in to the account that owns project `ibudcfsqsxjgxmngwrhk`.
* For testing: Python with Playwright. `tools/test/` has a fake Supabase (`mocksb.js`) and the tests `t12.py` (all pages, desktop and phone) and `t13.py` (Chinese reading questions). Serve the repository with `python3 -m http.server 8765` and run a test with `MPH_KEY=<key> python3 tools/test/t12.py`.

## 10. Unfinished, slow or not working well

1. Afaan Oromo has no voice. The device voice and espeak sounded robotic. The chosen plan is Narakeet, which added Oromo voices on 17 December 2026 (female Tiki, Amane, Merima, Adanech; male Mamo, Tariku, Bekele, Lemi, Siraj). It needs Yotham's own Narakeet account and payment. Make a few test sentences in two or three voices for him to choose before recording the course.
2. Library is nearly empty on purpose: Yotham said the old documents were not useful and new ones should be made.
3. The reader's bookmarks and resume work and are tested, but progress is saved as one block per book and merged between devices; a change made on two devices at the same moment can need a reload to appear. Saving each item as its own database record is on the roadmap.
4. GitHub Pages publishing was very slow on 30 December 2026 (one release waited about an hour in GitHub's queue).
5. Study series levels 3 to 5, German A2, Afaan Oromo Levels 2 to 4 and Chinese HSK 4 reading and HSK 5 are not written yet (shown locked).
6. The old planner items (recurring tasks, Trash with restore, weekly report for the boss) are no longer wanted since MPH became a study app.

## 11. What was planned next (agreed with Yotham on 30 December 2026)

1. Dialogue practice, the main focus. Hear a line, then pick the reply, fill in the missing word, put the lines in order, or say the reply aloud. For Chinese, German and Afaan Oromo.
2. A reading room in the Library: graded stories and dialogue scripts per language and level. Tap a word for its meaning and add it to flashcards, save a sentence to the Notebook, and finishing a story counts toward course progress. Lessons end with "Read more" linking to the matching story.
3. More Chinese reading: more stories and more questions per story (1.2.0 already hides the English during questions and adds word questions).
4. One streak and a weekly summary across all languages.
5. The Narakeet Oromo voice (section 10).
6. Yotham's own hard words file for Chinese: done in 1.3.0 as 小云练习 (section 7).

## How to release a change

1. Bump `CONFIG.version` in `js/store.js`, every `?v=` in `index.html`, the imports in the js files and `sw.js`, and the cache name in `sw.js`.
2. Add an entry to `CHANGELOG.md` and update `CLAUDE.md` if something changed in how things work.
3. Rebuild the one file copy: `python3 tools/standalone.py <path to esbuild>`.
4. Test with Playwright on desktop and phone sizes.
5. Commit and push to `main`.

## Design rules Yotham always wants

Premium, clean, unique and consistent. No dashes in any text, no decorative horizontal lines, no italics, one body font and one body size, big titles. Mansen colours: black dominant, green `#39B44A` only as an accent, never small green text on black. Full list in `CLAUDE.md`.
