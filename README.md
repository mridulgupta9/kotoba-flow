# KotobaFlow (ことばフロー)

**Live App:** https://mridulgupta9.github.io/kotoba-flow/  
**Roadmap & To-Do:** [ROADMAP.md](./ROADMAP.md)

A mobile-first Japanese learning web app & PWA focused on **active listening and speaking**, **adaptive spaced repetition**, **just-in-time grammar**, and **English → Japanese lookup**.

## Features
- **Listen & Speak Q&A:** Hear everyday Japanese questions (normal or slow 0.75×), speak your answer into the mic, get mora-level pronunciation diffing, play back your own voice vs. the model answer, and optionally use Gemini Audio Coaching.
- **Adaptive Vocab & Auto-Drip:** Automatically mixes a few new words into your queue when your review load is comfortable, and gradually fades Romaji/Kana training wheels as your mastery grows.
- **Just-in-Time Grammar:** Unfamiliar grammar patterns in Q&A prompts appear as clickable `+ New Grammar` chips that open a 60-second micro-lesson.
- **English → Japanese Lookup:** Powered by Jisho (via local proxy `/api/jisho`) with automatic offline fallback and one-tap `+ Add to Queue`.
- **Personal Word Vault & Import:** Filter by All / Learning / Mastered / Recent / Tricky, or paste/import `.csv` lists from your own textbooks or JA Sensei notes.
- **Kana Refresher:** Quick Hiragana/Katakana chart with audio playback and a recognition quiz.

## Running Locally
Use Python (3.10+):

```bash
python server.py
```

Then open `http://localhost:8080` in **Chrome** or **Edge** (recommended for Japanese Web Speech API recognition and TTS).

## Converting to an Android APK Later (Capacitor)
Because all frontend assets live cleanly inside `www/` with relative paths and zero build step, you can wrap it into an Android APK anytime once Node.js is installed:

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init KotobaFlow com.example.kotobaflow --web-dir www
npx cap add android
npx cap sync
npx cap open android
```
