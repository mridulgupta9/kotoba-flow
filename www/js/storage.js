import { CURATED_VOCAB } from './data/vocab.js';

const STORAGE_KEY = 'kotobaflow_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_STATE = {
  vocabProgress: {},
  customVocab: [],
  grammarLearned: [],
  settings: {
    scriptMode: 'adaptive', // 'adaptive' | 'romaji' | 'japanese'
    speechRate: 0.9,
    dailyNewLimit: 5,
    voiceName: '',
    geminiApiKey: '',
    geminiModel: 'gemini-2.5-flash'
  },
  stats: {
    streakDays: 0,
    lastStudyDate: null,
    totalSpoken: 0,
    totalReviewed: 0
  },
  quizBestScores: {},
  dailyActivity: {
    date: null,
    spoken: 0,
    reviewed: 0,
    quizzes: 0
  },
  lastDripDate: null
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
      quizBestScores: { ...(parsed.quizBestScores || {}) },
      dailyActivity: { ...DEFAULT_STATE.dailyActivity, ...(parsed.dailyActivity || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function getState() {
  return state;
}

export function getAllVocab() {
  return [...CURATED_VOCAB, ...state.customVocab];
}

export function getWordById(id) {
  return getAllVocab().find((w) => w.id === id) || null;
}

export function getWordProgress(id) {
  return state.vocabProgress[id] || null;
}

export function initDefaultQueue() {
  if (Object.keys(state.vocabProgress).length > 0) return 0;
  const now = Date.now();
  const starters = CURATED_VOCAB.slice(0, 6);
  for (const w of starters) {
    state.vocabProgress[w.id] = {
      status: 'learning',
      mastery: 0,
      intervalDays: 0,
      ease: 2.5,
      reps: 0,
      lapses: 0,
      nextReview: now,
      lastReviewed: null,
      addedAt: now
    };
  }
  state.lastDripDate = new Date().toISOString().slice(0, 10);
  saveState();
  return starters.length;
}

export function getDueWords() {
  const now = Date.now();
  return getAllVocab().filter((w) => {
    const p = state.vocabProgress[w.id];
    return p && p.nextReview <= now;
  });
}

export function getTrickyWords() {
  return getAllVocab().filter((w) => {
    const p = state.vocabProgress[w.id];
    return p && p.lapses > 0 && p.mastery < 4;
  });
}

export function autoDripNewWords() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastDripDate === today) return 0;

  const due = getDueWords();
  const tricky = getTrickyWords();
  if (due.length >= 6 || tricky.length >= 6) return 0;

  const limit = Math.max(1, Number(state.settings.dailyNewLimit) || 5);
  const now = Date.now();
  let added = 0;

  for (const w of getAllVocab()) {
    if (added >= limit) break;
    if (!state.vocabProgress[w.id]) {
      state.vocabProgress[w.id] = {
        status: 'learning',
        mastery: 0,
        intervalDays: 0,
        ease: 2.5,
        reps: 0,
        lapses: 0,
        nextReview: now,
        lastReviewed: null,
        addedAt: now
      };
      added++;
    }
  }

  state.lastDripDate = today;
  saveState();
  return added;
}

export function addWordToQueue(wordObj) {
  const now = Date.now();
  const existing = getAllVocab().find(
    (w) => w.id === wordObj.id || (w.kanji === wordObj.kanji && w.kana === wordObj.kana)
  );
  const targetId = existing ? existing.id : wordObj.id;

  if (!existing) {
    state.customVocab.unshift({ ...wordObj, id: targetId, isCustom: true });
  }

  if (!state.vocabProgress[targetId]) {
    state.vocabProgress[targetId] = {
      status: 'learning',
      mastery: 0,
      intervalDays: 0,
      ease: 2.5,
      reps: 0,
      lapses: 0,
      nextReview: now,
      lastReviewed: null,
      addedAt: now
    };
  } else {
    state.vocabProgress[targetId].nextReview = now;
  }

  saveState();
  return targetId;
}

export function removeCustomWord(wordId) {
  state.customVocab = state.customVocab.filter((w) => w.id !== wordId);
  delete state.vocabProgress[wordId];
  saveState();
}

export function resetWordProgress(wordId) {
  const now = Date.now();
  state.vocabProgress[wordId] = {
    status: 'learning',
    mastery: 0,
    intervalDays: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    nextReview: now,
    lastReviewed: null,
    addedAt: now
  };
  saveState();
}

export function gradeWord(wordId, quality) {
  const now = Date.now();
  const p = state.vocabProgress[wordId] || {
    status: 'learning',
    mastery: 0,
    intervalDays: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    nextReview: now,
    lastReviewed: null,
    addedAt: now
  };

  if (quality === 'again') {
    p.reps = 0;
    p.lapses += 1;
    p.intervalDays = 0;
    p.mastery = Math.max(0, p.mastery - 1);
    p.ease = Math.max(1.3, p.ease - 0.2);
    p.nextReview = now + 10 * 60 * 1000; // 10 min
    p.status = 'learning';
  } else if (quality === 'good') {
    p.reps += 1;
    if (p.reps === 1) p.intervalDays = 1;
    else if (p.reps === 2) p.intervalDays = 3;
    else p.intervalDays = Math.round(p.intervalDays * p.ease);
    p.mastery = Math.min(5, p.mastery + 1);
    p.nextReview = now + p.intervalDays * DAY_MS;
    p.status = p.mastery >= 4 ? 'mastered' : 'learning';
  } else if (quality === 'easy') {
    p.reps += 1;
    p.ease = Math.min(3.0, p.ease + 0.15);
    p.intervalDays = p.reps === 1 ? 3 : Math.max(4, Math.round(p.intervalDays * p.ease * 1.3));
    p.mastery = Math.min(5, p.mastery + 2);
    p.nextReview = now + p.intervalDays * DAY_MS;
    p.status = p.mastery >= 4 ? 'mastered' : 'learning';
  }

  p.lastReviewed = now;
  state.vocabProgress[wordId] = p;
  state.stats.totalReviewed += 1;
  ensureTodayActivity().reviewed += 1;
  touchStreak();
  saveState();
}

function ensureTodayActivity() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.dailyActivity.date !== today) {
    state.dailyActivity = { date: today, spoken: 0, reviewed: 0, quizzes: 0 };
  }
  return state.dailyActivity;
}

export function getDailyProgress() {
  const d = ensureTodayActivity();
  const spokenGoal = 2;
  const reviewedGoal = 3;
  const quizzesGoal = 1;
  const completedCount =
    (d.spoken >= spokenGoal ? 1 : 0) +
    (d.reviewed >= reviewedGoal ? 1 : 0) +
    (d.quizzes >= quizzesGoal ? 1 : 0);
  return {
    spoken: d.spoken,
    spokenGoal,
    reviewed: d.reviewed,
    reviewedGoal,
    quizzes: d.quizzes,
    quizzesGoal,
    completedCount,
    allDone: completedCount === 3
  };
}

export function getShareSummaryText() {
  const d = getDailyProgress();
  const streak = state.stats.streakDays || 1;
  const check = (done) => (done ? '✅' : '⬜');
  return [
    `KotobaFlow • Day ${streak} 🇯🇵`,
    `${check(d.spoken >= d.spokenGoal)} Speak ${d.spoken}/${d.spokenGoal}`,
    `${check(d.reviewed >= d.reviewedGoal)} Vocab ${d.reviewed}/${d.reviewedGoal}`,
    `${check(d.quizzes >= d.quizzesGoal)} Quiz ${d.quizzes}/${d.quizzesGoal}`,
    'https://mridulgupta9.github.io/kotoba-flow/'
  ].join('\n');
}

export function recordSpokenPractice() {
  state.stats.totalSpoken += 1;
  ensureTodayActivity().spoken += 1;
  touchStreak();
  saveState();
}

export function recordQuizScore(quizId, score, total) {
  const prev = state.quizBestScores[quizId];
  if (!prev || score > prev.score) {
    state.quizBestScores[quizId] = { score, total, updatedAt: Date.now() };
  }
  ensureTodayActivity().quizzes += 1;
  touchStreak();
  saveState();
}

function touchStreak() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.stats.lastStudyDate === today) return;
  const yesterday = new Date(Date.now() - DAY_MS).toISOString().slice(0, 10);
  state.stats.streakDays = state.stats.lastStudyDate === yesterday ? state.stats.streakDays + 1 : 1;
  state.stats.lastStudyDate = today;
}

export function toggleGrammarLearned(grammarId, forceVal = null) {
  const has = state.grammarLearned.includes(grammarId);
  const next = forceVal !== null ? forceVal : !has;
  if (next && !has) state.grammarLearned.push(grammarId);
  if (!next && has) state.grammarLearned = state.grammarLearned.filter((id) => id !== grammarId);
  saveState();
  return next;
}

export function isGrammarLearned(grammarId) {
  return state.grammarLearned.includes(grammarId);
}

export function getWordDisplayMode(wordId) {
  const mode = state.settings.scriptMode;
  if (mode === 'romaji') return { showRomaji: true, showKana: true };
  if (mode === 'japanese') return { showRomaji: false, showKana: false };
  const p = state.vocabProgress[wordId];
  const mastery = p ? p.mastery : 0;
  if (mastery <= 1) return { showRomaji: true, showKana: true };
  if (mastery <= 3) return { showRomaji: false, showKana: true };
  return { showRomaji: false, showKana: false };
}

export function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  saveState();
}

export function exportBackupJson() {
  return JSON.stringify(state, null, 2);
}

export function importBackupJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || !parsed.vocabProgress) {
    throw new Error('Invalid backup file format.');
  }
  state = {
    ...structuredClone(DEFAULT_STATE),
    ...parsed,
    settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
    stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) }
  };
  saveState();
}
