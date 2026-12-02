# KotobaFlow Roadmap & To-Do

Live app: **https://mridulgupta9.github.io/kotoba-flow/**

---

## Completed (v0.1)
- [x] **Listen & Speak Q&A:** Spoken Japanese questions (normal & 0.75× slow), mic speech-to-text, and typed fallback
- [x] **Pronunciation Feedback:** Kana/mora diffing, long-vowel/`っ` hints, and "My Voice vs. Model Answer" shadowing playback
- [x] **Adaptive SRS & Auto-Drip:** Automatically mixes new words into the queue when due load is light, fading Romaji/Kana training wheels as mastery grows
- [x] **Personal Word Vault & Import:** Filter by All / Learning / Mastered / Recent / Tricky + paste/CSV import for JA Sensei or *Irodori* notes
- [x] **Just-in-Time Grammar:** Clickable `+ New Grammar` chips on Speak prompts opening 60-second micro-lessons
- [x] **2–3 Min Quick Quizzes:** Hiragana Sprint, Katakana Sprint, Important Kanji (40), Grammar Types, and Mixed Warmup
- [x] **Kana Refresher:** Full Hiragana/Katakana chart with audio and quick quiz
- [x] **3-Minute Daily Win & Share Score:** Daily mini-checklist (`2 Speak + 3 Vocab + 1 Quiz`) and one-tap shareable score card
- [x] **GitHub Pages Deployment:** Auto-deployed live HTTPS link

---

## Phase 1 — JLPT Level & Combo Selector (N5, N4, N3…)
- [ ] **Multi-Select Level Picker:** Toggle any single level or combination (e.g., `N5 only`, `N5 + N4`, `N4 + N3`) from the header or Settings
- [ ] **Smart Filtering Everywhere:** Auto-drip vocab, Speak Q&A prompts, Quick Quizzes, and the Grammar Library pull only from your active level combo (while always keeping your custom/imported words)
- [ ] **Per-Level Progress Dashboard:** Track completion per level (e.g., `N5: 45/400 words • 22/100 kanji • 12/35 grammar`)
- [ ] **60-Second Placement & Skip:** "I Already Know This" quick-master button so returning learners don't get bored on basics

---

## Phase 2 — Scalable Content Packs (Lazy-Loaded JSON)
- [ ] **Full N5 Pack:** ~400–500 high-frequency words, 100 core N5 kanji, 35+ grammar micro-lessons, 60+ Speak prompts
- [ ] **N4 Pack:** ~300+ N4 words, ~150 N4 kanji, core conversational grammar (plain/casual form, `〜てもいい`, `〜なければいけない`, `〜と思う`, potential `〜られる`), and 50+ Speak prompts
- [ ] **N3 Bridge Pack:** Natural everyday phrasing (`〜はず`, `〜わけ`, `〜ように`) and real-life nuances
- [ ] **Real-Life Topic Mix-ins:** *Travel Survival*, *Food & Ordering*, *Daily Chat*, and *Casual/Anime Speech*

---

## Phase 3 — Longer Conversations & Speaking Upgrades
- [ ] **Longer Multi-Turn Conversations (AI + Free Branching):**
  - [ ] *Free / Local Mode:* 4–6 turn branching roleplays (ramen shop, train station, hotel check-in, weekend plans) that weave in your due vocab
  - [ ] *AI Conversation Mode (when Gemini API key / credits are available):* Free-form multi-turn voice chat with an AI Japanese partner constrained to your active JLPT levels, naturally weaving in due words, offering gentle inline hints if you get stuck, and ending with a **Post-Chat Recap** (pronunciation notes, grammar tips, and one-tap `+ Add` for new words)
- [ ] **Audio-First "Challenge" Toggle:** Hide Japanese text until *after* you listen and attempt an answer
- [ ] **Hands-Free Commute Mode:** Auto-plays question → chime → listens → gives feedback → advances without touching the screen
- [ ] **Casual vs. Polite Peek:** Toggle a quick casual equivalent on Speak answers (e.g. `食べたいです` → `食べたい！`)
- [ ] **Tricky-Word ("Leech") Rescue:** Automatically surface words missed 3+ times in a fresh Speak prompt or mini-quiz
- [ ] **Streak Freeze (1/week):** Protect your streak on busy days so one missed day doesn't reset momentum
- [ ] **Weekly Voice Progress Bookmark:** Save one spoken clip per week to hear your improvement over time

---

## Phase 4 — Hosting, Sharing & Android APK
- [ ] **Serverless `/api/tts` & `/api/jisho` Proxy (Cloudflare Pages / Netlify):** Bring full live MP3 audio and 180k-word Jisho lookup to the hosted web version
- [ ] **Android `.apk` (Capacitor):** Package `www/` into an installable Android app with offline support and native speech hooks
- [ ] **Friend Deck Sharing:** One-click export/import of custom vocab lists to share with friends
- [ ] **Optional Cross-Device Sync:** Sync Word Vault and streaks across laptop and phone
