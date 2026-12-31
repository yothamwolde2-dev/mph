# Changelog

## 1.3.0, 31 December 2026

* Chinese: a new level 小云练习 (Xiǎoyún liànxí), Practice with Xiao Yun, at the top of Levels, kept apart from the HSK lists. Topics (Restaurant, Shopping, Weather, General), each with Hard words, Mistakes and Phrases and a Practise round, plus Similar words: sound alike pairs side by side with a Test my ear round.
* The practice words come from a new source file `zh_my_words.txt`, locked into `content/zh-mine.bin` by `tools/zh_mine.py`. HSK levels are filled from the HSK 2.0 list. The hard words also show in the Notebook.
* The one file copy in `dist/` was not rebuilt for this release (no esbuild here); it is still 1.2.0.

## 1.2.0, 30 December 2026

* MPH is now a study app. The menu is Today, Learning, Library and Notebook, with Settings at the bottom. Projects, Plan, the mind map and the calendar are gone from the menu; their data stays in the workspace untouched, and old links lead to Today.
* Today (`js/study.js`): one plan for the day. Chinese first (reviews and five new words), then the other languages, then reading.
* Notebook (`js/study.js`): Chinese saved sentences with sound, Chinese hard words, hard words of every open German and Afaan Oromo level, and bookmarks and highlights in books.
* Library shows only the Coffee manual (`SHELF` in book.js). The other books stay in the content and can come back by adding their id.
* Chinese reading: the English stays hidden while the questions are open and comes back once every question is answered. Each text now has up to four extra questions on the meaning of its words, harder words first.

## 1.1.4, 14 December 2026

* Afaan Oromo is rebuilt on Yotham's own standard: Foundations (14 days and an exam) and Level 1 (400 words in 80 days of five, 24 grammar points, 80 readings and an exam), both open at the same time. Levels 2 to 4 are shown locked.
* Foundations has 405 practice questions, about 25 a day: the lesson questions plus extra practice on every word in the lesson, both ways, and typing in Qubee. Its 80 words are in the flashcards.
* The robotic computer voice for Afaan Oromo is removed; listening returns when a good voice exists.
* Languages hide the Grammar tab when a level has no grammar.

## 1.1.3, 10 December 2026

* Library: The Skill Atlas, a new book on Coordination, Project management, Finance and AI. All 44 skills defined, with what each is for, a worked example, how to learn it and how long it takes; a pace slider turns every time into weeks and months at your hours per week.
* Chinese writing lessons show the handwritten animation and the printed form side by side.

## 1.1.2, 10 December 2026

* Chinese writing lessons: tracing is optional. After the animation, Next character moves on; Trace it is there when you want it.

## 1.1.1, 10 December 2026

* Chinese: new HSK 4 words now come in a fixed random order instead of alphabetical.
* Chinese: a bookmark on every example sentence and every story or dialogue line; saved sentences have their own Saved tab and sync between devices.
* Chinese dictation: the pinyin counts as right without tones; tones typed are checked as a bonus and never turn a right answer wrong. ü can be typed as u or v.
* Chinese voice: the best Chinese voice on each device is chosen (premium and female voices first), and a Voice page in Listening lets you pick and test one per device.

## 1.1.0, 10 December 2026

* Chinese is rebuilt as one course on the HSK 2.0 standard (the six old levels), shown as a building: Radicals at the base, then HSK 1 (writing), HSK 2 (listening), HSK 3 (reading) and HSK 4 (new vocabulary). Locked rooms show a lock.
* Today page: the required core is all due flashcards plus five new HSK 4 words; reviews come first. Recommended: one HSK 3 reading, one HSK 2 listening, one writing session, one radical lesson and a YouTube tick box.
* Spaced repetition per track (reading, listening, writing, vocabulary) with three ratings only: Red, Yellow, Green. Red words go to Hard Words and leave after two Greens in a row.
* Reading: stories and dialogues with tap to look up, recall rounds of exactly 10, fill in the blank, sentence ordering. Listening: recall rounds by sound, dialogues line by line, dictation, tone training.
* Writing with stroke animation and tracing (Hanzi Writer), Finished lessons come back as writing flashcards the next day with a suggested rating.
* 100 radical lessons with stories, examples and quizzes; all 214 Kangxi radicals; the basic and compound strokes and the stroke order rules.
* Sunday quiz of the week's words in two parts (20 and 15). A Progress page with tracks, a 30 day chart and the core streak.
* Answer positions are now shuffled everywhere (the right answer was usually the second one).
* Projects no longer show priority numbers; the Plan page no longer shows the green priority dots.
* Screens no longer redraw when nothing changed, which removes the short flicker on the Mac.

## 1.0.2, 5 December 2026

* MPH Presenter, a separate app, now lives at /mph/presenter/. MPH's offline copy leaves that folder alone, so the two apps never mix.
* Old offline copies from earlier versions are cleaned up properly.

## 1.0.1, 18 November 2026

* The MPH wordmark is back at the top of the sidebar, large, with its green square. The Mansen logo is gone.
* Mind map, step by step like a work breakdown structure: it starts as one circle that says Mind map. Tap it and your branches appear, tap a branch and the items under it appear, tap an item and its own items appear, as deep as your projects go. Opening a branch closes its neighbours so the map stays tidy, the view glides to what you opened, and Open all and Close all are at the top.
* Plan: the top priority star is now a green gradient mark.

## 1.0.0, 18 November 2026

* A new look, Glass: frosted white panels on a soft blue grey field, rounded forms, sentence case headings in Montserrat, and a floating sidebar with the Mansen wordmark. The Black theme is still in Settings, Appearance.
* Home, redesigned: a black greeting card with your date, a line about your day and quick buttons, four figures (open for today, done this week, projects moving, reminders this week), the mind map, then Today, Projects pulse, the calendar and reminders.
* Mind map on Home: your goal in the centre, every project topic a coloured branch, every item a leaf. It is the same tree as Projects, so anything you add, rename, recolour or delete on the map is in Projects, and the other way round. Select any branch to edit it, set its status, add items under it, go deeper, or open it in Projects. Bring in your plan map with one tap: Branding studio, Smart City, Arada Mall, Company tools and Learning, with their workstreams and work packages.
* Calendar: a live clock card, then the month on a frosted sheet with today in black and green dots for busy days.

## 0.9.9, 10 November 2026

* Plan: unfinished tasks now stay on the day they were planned. They are no longer pulled into today, on the Plan page or on Home.
* Plan: every day card has a Tasks label, and below the tasks a Summary where you write how the day went. Summaries sync and can be undone.

## 0.9.8, 30 October 2026

* Library: new book, Incoterms and Payment, the first topic of International Business. The eleven Incoterms 2020 rules animated from the seller's warehouse to the buyer's door (risk and cost bars, customs, insurance, the A1 to A10 and B1 to B10 obligations), a loss simulator with Institute Cargo Clauses, the Djibouti corridor (FOB Djibouti against FCA Modjo), general average, the payment ladder, animated letter of credit and D/P and D/A collections, a UCP 600 discrepancy desk, guarantees and digital trade, Ethiopian NBE and ECTA rules, eighteen real case files, a terms chooser, a twenty question test and a glossary.
* Library: new book, Brand. The 2026 Edition. Twelve chapters from what a brand is (with the masters' own words) to strategy, guidelines, visual identity, the website in the AI era, applications, branding with AI and copyright, gender and brands, brand value, protection in Ethiopia, brands of Africa and the twelve steps to working like a professional. Real case files, a positioning builder, a distinctive asset grid, a touchpoint audit and checklists that remember.

## 0.9.7, 29 October 2026

* Library: new book, Mansen Smart City Project Explanation. An interactive guide to the Shaggar City proposal (roadway AI cameras, smart parking, EV charging, one control platform): tap any underlined word for its meaning, play with simulators for the corridor, network ring, gate, charger power sharing, storage and the programme, a glossary, a quiz, and a Present mode that turns every chapter into a full screen slide.

## 0.9.6, 26 October 2026

* Home: a softer greeting. Your name is smaller and lighter, white fading into a pale green, with the greeting above it in quiet grey.

## 0.9.5, 26 October 2026

* Home, redesigned: a quiet black hero with a slow green glow and one greeting, Good afternoon, Yotham. Below it only what needs you: your reminders for the week (shown only when there are some), the projects pulse and the calendar.
* iPhone: the item panel for a project or task has a Back button at the top, clear of the notch, and the phone's back gesture closes it.

## 0.9.4, 26 October 2026

* Dahua book: the 3D models are gone. Every product shows Dahua's own photo again, cropped close so the product fills its card, on the same light grey as Dahua's website. Hover a card and the product grows, as on dahuasecurity.com, and the View button turns green. Open a product to see every angle Dahua publishes; hover the large photo to look closer. Photos added for the ITC215, ITC431 Spotter Nano, the indoor dome and DSS. The photos now live inside the book, so they load fast and work offline.

## 0.9.3, 19 October 2026

* Dahua book: every product is a 3D model again, now drawn to match Dahua's own photos: the sculpted white and black ITC439 and ITC215, the bullet camera with its sun shield and wall bracket, the grey ITC413 with its junction box, the ITC952 with its illuminator, the gunmetal ITC314 drum, the Spotter Nano, the NVR with its real rear panel, and the door stations, face terminal and guidance sign carrying the real product faces. Truer colours and softer light.

## 0.9.2, 19 October 2026

* Dahua book: the first real 3D models, made from Dahua's own product photos, so shape and texture match the product: the ITC439 outdoor parking detector and the ITC952 enforcement camera. Open either and it turns a full 360. More products follow as they are generated and checked.

## 0.9.1, 19 October 2026

* Dahua book: the drawn 3D models are gone. Products show Dahua's own photos again until real 3D models made from those photos are added. The viewer now loads textured model files (GLB) per product from content/models, turns them a full 360 and falls back to the photos.

## 0.9.0, 19 October 2026

* Dahua book, products in 3D: every camera, detector, recorder, terminal, door station, hub, barrier, sign and charger is now a 3D model drawn with three.js and lit like a studio shot. Open a product and it turns a full 360; drag to turn it, scroll to zoom, tap 360 to turn again. Dahua's own photos are still one tap away under Product photos.
* New chapter, Installation, from survey to handover: eight stages with who does what, an ANPR lane designer (height, distance, offset, resolution, with angles and pixels on the plate), a parking guidance planner, a PoE power budget, a commissioning checklist that is saved, and installer notes per product.
* New chapter, City Brain and DataV, explained: the path of one signal from a Dahua device to City Brain and the DataV wall, one event end to end, four animated use cases (adaptive signals, emergency priority, incident detection, citywide parking with pay after leaving), DataV in four steps, a live DataV style wall, and the three real integration paths.
* New chapter, Where it runs today: a 3D globe with Hangzhou, Macau, Kuala Lumpur, the Meskel Square car park in Addis Ababa, a Danish airport and the Polish Tricity, and Hangzhou year by year from 2016 to 2020. Thirteen new sources.
* Polish: no dashes or divider lines anywhere in the book, the roadmap no longer overlaps on iPhone, softer cards, pill tabs and buttons.

## 0.8.3, 19 October 2026

* Reminders on the Plan page: add one with a day, a time and a repeat (once, every day, every weekday, every week, every month), or from any task's menu with Remind me. They show in the Reminders panel, on their day in the week board and in Today on Home.
* Notifications: turn them on per device in Settings, Notifications. Reminders then arrive on the iPhone and the Mac even when MPH is closed (on iPhone, open MPH from its Home Screen icon first; iOS 16.4 or later). While MPH is open, a reminder also rings in the app with a soft chime, Done and Snooze 10 minutes.
* Project reminders now ring too, at your morning time, and a daily briefing each morning tells you how many tasks you have and your top priorities. Both are set in Settings.

## 0.8.2, 18 October 2026

* Dahua book: more product photos in the 360 viewer: ASI7213X face recognition terminal (6 angles), D-Volt Mini EV charger (6), IPC-HFW3849T1 WizSense bullet (3) and the IPMECD-2032 barrier.

## 0.8.1, 18 October 2026

* Dahua book: real product photos from Dahua's own product pages on a premium studio stage, and a 360 viewer. Open a product and it turns once; drag to turn it yourself, or tap 360. Where Dahua publishes several angles (the VTO2311R-WP door station has eight) the viewer turns through them. Photos now on: ITC439, ITC314-PH3A-F, ITC314-PH3A-TF, ITC413, ITC952, NVR5216-EI, VTO2311R-WP, VTO2202F-P, ARC3000H-W2 and the IPMPGI-1033 guidance screen.

## 0.8.0, 18 October 2026

* German A1 and Afaan Oromo Level 1 are now real courses, not only flashcards. A new Course tab teaches in order: 16 German lessons and 10 Afaan Oromo lessons, each with goals, explanations, phrases with sound, tables, culture notes, the lesson's words, its grammar, its dialogs and readings, exercises, a writing task saved to your account, a five question check and recommended YouTube videos.
* Afaan Oromo has sound: a computer voice for every word, example, dialog line and phrase (660 clips), following Qubee spelling. Tap any highlighted word in a lesson to hear it. New grammar: the subject form, adjectives, numbers, joining ideas, this and that, wanting and being able. Three new dialogs and five new exercise sets.
* New Progress tab for every language level: how much of the level is done and what is left, lessons, words mastered, exercises passed, dialogs, your rhythm over four weeks, your hard words (every word you mark Again or Hard until you master it) with a practice deck, and every question you got wrong, to repeat until it is right. Export as a designed report (HTML, print to PDF) and your hard words as a list for Excel or Numbers.
* A Back button at the top of every screen, on Mac and iPhone, that returns to the screen you came from.
* Earlier versions: MPH now keeps a daily copy of your workspace in your database for 30 days (Settings, Data, Earlier versions), and you can bring any of them back.
* Offline copy of MPH: one file that opens by double click and still signs in to your data (Settings, Data). Built by tools/standalone.py.

## 0.7.0, 18 October 2026

* New course in five levels: Security. Levels 1 and 2 are open: cyber security, identity, servers and how to prove they are protected, networks, camera and IoT security, smart city security, AI security, AI agents that control computers, data centres including AI data centres, incident response, Ethiopian law, threat modelling, cryptography, hardening, secure video design, IEC 62443, security operations, application and AI security engineering, and risk in numbers. 24 chapters with diagrams drawn for the book.
* New interactive book: The Integration Atlas. How cameras, recorders, servers and platforms talk to each other: networks, video streams, ONVIF, Dahua's SDK, HTTP API and DSS Pro, GB/T 28181, events, Alibaba Cloud City Brain and DataV, Xiaomi and smart homes, European and American systems, smart city architecture and how to make every connection safe. Six tools: a system map, a bandwidth and storage calculator, a stream address builder, a safety checklist, an integration path finder and a quiz.
* The Dahua book has a new chapter, Reading Dahua model names, with a live decoder (try DHI-ITC439-PW1H-Z), and real Dahua product photos on the first products, with drawings as a fallback offline.
* Study books can now carry diagrams.

## 0.6.1, 18 October 2026

* A clear Back button in every book, manual, document and language lesson, on Mac and iPhone. From a chapter it returns to the contents, from the contents to where you opened the book (Library, a course page or Home).
* On iPhone the reading bar puts the title on its own line so nothing is squeezed.

## 0.6.0, 18 October 2026

* Library has five courses in five levels: International Business, Project Management, Finance, Information Technology and Artificial Intelligence. Each opens on its own page with the scope (what it covers, what it does not, how it works, which standards it follows) and the journey from Foundation to Practitioner, Professional, Specialist and Expert.
* Levels 1 and 2 are open for all five, 120 chapters in total. Every chapter runs Learn, Understand, See it in practice, Practice with a model answer, Decide, a quiz, take aways and a private reflection. Each level ends with case studies, simulations, worked exercises, templates, a glossary and a mastery checklist. Levels 3 to 5 are shown locked.
* New Exercises section in study books, with self marking.
* All ten books open offline.

## 0.5.0, 18 October 2026

* German A1 is open: 629 words with articles, plurals and verb forms, 34 grammar points covering the whole A1 syllabus, 15 dialogs, 8 reading and listening texts (emails, adverts, announcements), and 32 exercise sets with 203 questions (choose or type the answer, with explanations and audio). A2 and B1 are shown locked.
* Afaan Oromo Level 1 is open: 195 words, 14 grammar points (including Ethiopian time), 6 dialogs and 8 exercise sets. Devices have no Afaan Oromo voice, so it is a reading course; Level 2 is shown locked.
* New Exercises tab for languages; your best score per set is saved and synced.
* The language screens now work for any language: labels, voices and fonts follow the language.

## 0.4.0, 17 October 2026

* New Plan page replaces Tasks and Week. It cascades from the month to the day: the month's focus (up to five outcomes), the Big 3 for the week (each can support a month goal), a to do list for the week, every day of the week with its tasks, reminders and project items due, and a weekly review (what went well, what got in the way, focus for next week) with the week's score.
* Star up to three top priorities a day. Unfinished tasks from earlier days wait in Today with Move to today. Move any task to another day, to this week, or to next week from its menu, or drag it on the Mac. Tap a task's text to edit it.
* Home: today's tasks with quick add, a month calendar (tap a day to plan it), and sticky notes in Mansen colours. Tapping MPH goes Home.
* Projects: priority shows as a numbered badge (1 green, 2 white, 3 grey), click it to change. Due dates are optional. Sub items are light: status, add to plan, notes, reminders, delete. Every item has an Add to tasks button (Today, Tomorrow, This week); finishing the task marks the item Done.
* Menu: Home, Projects, Plan, Learning, Library.
* Delete buttons use a bin icon. Backup export includes reading and course progress.

## 0.3.0, 17 October 2026

* Library is now your bookshelf: Corporate Management, the Coffee Sourcing and Export Intelligence manual and The Intelligent District (Dahua) as covers. Learning keeps languages and courses.
* The Coffee manual and the Dahua proposal keep their own design and every interactive tool (origin explorer, price calculator, checklists, glossary, parking and traffic simulations), with MPH bookmarks, highlights, contents, search and resume on top. Checklists and forms you fill in are saved and synced.
* Bookmarks, highlights and reading position now merge between Mac and iPhone instead of one device overwriting the other. A Mac that stays open picks up what you did on the iPhone when you come back to it.
* Your place is saved the moment you leave the app.
* Mac keyboard in books: B bookmarks, H highlights the selection, arrows move between sections.
* MPH updates itself: a new version is picked up when you open the app and switched in at the next page change.
* Home shows your books with Continue reading.

## 0.2.0, 17 October 2026

* New Learning section, built natively for speed: no uploads needed, everything opens instantly and works offline.
* Languages: Chinese with HSK 2 (from the Tingdong lab) and a new HSK 3 course with 307 words, 16 long dialogs, 4 listening passages and 24 grammar points. HSK 4 and HSK 5 are locked. German and Afaan Oromo are ready as places for future courses.
* Flashcards with spaced repetition in four decks: read, listen, recall and grammar patterns, with audio from the device's Chinese voice.
* Dialog player with play all, speed, listen only mode, pinyin and English toggles, and comprehension questions.
* Listening drills: hear the word, hear the sentence, dialog challenge, listening passages. Missed words return to the Listen deck.
* Study book reader for Corporate Management Book 1: contents, visible bookmark ribbons, resume to the exact paragraph, highlights with notes, search, glossary, cases, skills, frameworks, templates, simulations and quizzes.
* Private content: course and book files are locked with a key that only your login can read.

## 0.1.3, 16 October 2026

* Reader: the document area is pinned to the full space, fixing the black screen in Safari.
* Reader: reading progress follows one scroll area, so the percentage no longer jumps.
* Works offline: the app opens with your saved login, every document downloads in the background after sign in, document progress is kept on the device and synced when the connection returns.

## 0.1.2, 16 October 2026

* Much faster: the app opens from the copy kept on the device and updates itself in the background.
* Documents download once and then open instantly from the device.
* Screen redraws are combined, the page fade plays only when you change page, and saving status no longer redraws the screen.
* Saving to the device happens in the background so taps never wait.

## 0.1.1, 16 October 2026

* New reader tools: resume where you left off, bookmarks with notes, highlights with notes, contents, search inside the document, text size, reading progress on every tile, focus mode.
* Uploading HTML now works in Safari on Mac and iPhone (the file picker is attached to the page).
* The upload dialog keeps what you typed when the app refreshes in the background.
* New collections must be named; uploads default to your first existing collection.
* Home shows how to install MPH as an app until it runs as one.
* Background sync no longer redraws the screen when nothing changed.

## 0.1.0 Foundation, 16 October 2026

* Private login, workspace saved to Supabase and kept on the device for offline use.
* Home with greeting, key figures, quick add and five customizable sections.
* Projects carried over from the Work Portfolio with unlimited levels, five statuses, automatic progress, notes, reminders, due dates, priority and the Brand identity template.
* Tasks, Week with goals and reflection.
* Learning and Library: upload HTML documents, organize into courses and collections, read them inside the app with progress saved per document.
* Undo and redo for every change, kept across reloads.
* Black and light themes, installable on iPhone and Mac.
