import { HIRAGANA, KATAKANA } from '../data/kana.js';
import { IMPORTANT_KANJI } from '../data/kanji.js';
import { getState, recordQuizScore } from '../storage.js';
import { speakJapanese } from '../speech.js';

const KATAKANA_WORDS = [
  { char: 'コーヒー', romaji: 'koohii', meaning: 'coffee' },
  { char: 'ラーメン', romaji: 'raamen', meaning: 'ramen' },
  { char: 'コンビニ', romaji: 'konbini', meaning: 'convenience store' },
  { char: 'レストラン', romaji: 'resutoran', meaning: 'restaurant' },
  { char: 'パン', romaji: 'pan', meaning: 'bread' },
  { char: 'ホテル', romaji: 'hoteru', meaning: 'hotel' },
  { char: 'タクシー', romaji: 'takushii', meaning: 'taxi' },
  { char: 'テレビ', romaji: 'terebi', meaning: 'TV' }
];

const GRAMMAR_QUESTIONS = [
  { prompt: '私 ___ 学生です。', hint: 'Topic marker ("wa")', answer: 'は', choices: ['は', 'を', 'に', 'で'], explanation: 'は (pronounced "wa") marks the topic of the sentence.', audio: 'わたしはがくせいです。' },
  { prompt: '水 ___ 飲みます。', hint: 'Direct object marker', answer: 'を', choices: ['を', 'が', 'は', 'に'], explanation: 'を (o) marks the direct object receiving the verb action.', audio: 'みずをのみます。' },
  { prompt: '駅 ___ 行きます。', hint: 'Destination marker', answer: 'に', choices: ['に', 'で', 'を', 'が'], explanation: 'に (or へ) marks the destination with movement verbs like 行く.', audio: 'えきにいきます。' },
  { prompt: '家 ___ 勉強します。', hint: 'Place where an action happens', answer: 'で', choices: ['で', 'に', 'を', 'は'], explanation: 'で marks the location where an activity takes place.', audio: 'いえでべんきょうします。' },
  { prompt: '音楽 ___ 好きです。', hint: 'Particle used with 好き (like)', answer: 'が', choices: ['が', 'を', 'で', 'に'], explanation: 'Adjectives like 好き (suki) take が before them.', audio: 'おんがくがすきです。' },
  { prompt: '元気です ___。', hint: 'Turn a statement into a question', answer: 'か', choices: ['か', 'ね', 'よ', 'を'], explanation: 'Add か at the end of a polite sentence to make a question.', audio: 'げんきですか。' },
  { prompt: '昨日、ラーメンを食べ ___。', hint: 'Polite past tense ("ate")', answer: 'ました', choices: ['ました', 'ます', 'ません', 'たい'], explanation: '〜ました is the polite past tense ending.', audio: 'きのう、らーめんをたべました。' },
  { prompt: '日本へ行き ___ です。', hint: '"Want to go"', answer: 'たい', choices: ['たい', 'ます', 'ました', 'て'], explanation: 'Attach たい to a verb stem to express "want to...".', audio: 'にほんへいきたいです。' },
  { prompt: '今、日本語を勉強し ___。', hint: 'Ongoing action ("am studying")', answer: 'ています', choices: ['ています', 'ました', 'ませんか', 'たいです'], explanation: '〜ています expresses an ongoing action ("-ing").', audio: 'いま、にほんごをべんきょうしています。' },
  { prompt: 'コーヒーを飲み ___。', hint: 'Polite invitation ("Would you like to...?")', answer: 'ませんか', choices: ['ませんか', 'ました', 'ています', 'です'], explanation: '〜ませんか is a polite way to invite someone.', audio: 'こーひーをのみませんか。' },
  { prompt: '楽しいです ___、毎日勉強します。', hint: '"Because" it is fun...', answer: 'から', choices: ['から', 'まで', 'より', 'けど'], explanation: 'から comes at the end of the reason clause ("because").', audio: 'たのしいですから、まいにちべんきょうします。' },
  { prompt: 'うちに猫が ___。', hint: 'Existence for living beings', answer: 'います', choices: ['います', 'あります', 'します', 'いきます'], explanation: 'Use います for people and animals; あります for things.', audio: 'うちにねこがいます。' },
  { prompt: '今日は時間が ___。', hint: 'Existence for things/time', answer: 'あります', choices: ['あります', 'います', 'です', 'します'], explanation: 'Use あります for objects, places, and abstract things like time.', audio: 'きょうはじかんがあります。' },
  { prompt: '明日、仕事し ___。', hint: 'Polite negative ("won’t work")', answer: 'ません', choices: ['ません', 'ます', 'ました', 'たい'], explanation: '〜ません is the polite present/future negative.', audio: 'あした、しごとしません。' },
  { prompt: '朝ごはん ___ パンを食べます。', hint: 'Time/occasion marker ("for breakfast")', answer: 'に', choices: ['に', 'を', 'が', 'か'], explanation: 'に marks a specific time or meal occasion.', audio: 'あさごはんにぱんをたべます。' }
];

const QUIZ_TYPES = [
  { id: 'hiragana', icon: 'あ', title: 'Hiragana Sprint', desc: 'Basic + dakuten characters, audio & romaji' },
  { id: 'katakana', icon: 'ア', title: 'Katakana Sprint', desc: 'Katakana characters + loanwords (コーヒー, パン)' },
  { id: 'kanji', icon: '漢', title: 'Important Kanji', desc: '40 essential N5 kanji with readings & examples' },
  { id: 'grammar', icon: '📐', title: 'Grammar Types', desc: 'Particles (は/を/に/で) & verb endings' },
  { id: 'mixed', icon: '⚡', title: '2-Min Mixed Warmup', desc: 'Quick blend of Kana, Kanji & Grammar' }
];

let activeSession = null;
let timerInterval = null;

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildKanaQuestion(script) {
  const pool = (script === 'hiragana' ? HIRAGANA : KATAKANA).filter((k) => k.char);
  if (script === 'katakana' && Math.random() < 0.3) {
    const word = KATAKANA_WORDS[Math.floor(Math.random() * KATAKANA_WORDS.length)];
    const distractors = shuffle(KATAKANA_WORDS.filter((w) => w.romaji !== word.romaji)).slice(0, 3);
    return {
      tag: 'Katakana Word',
      prompt: word.char,
      sub: 'What does this katakana word read as?',
      answer: `${word.romaji} (${word.meaning})`,
      choices: shuffle([word, ...distractors]).map((w) => `${w.romaji} (${w.meaning})`),
      explanation: `${word.char} = ${word.romaji} (${word.meaning})`,
      audio: word.char
    };
  }

  const target = pool[Math.floor(Math.random() * pool.length)];
  const distractors = shuffle(pool.filter((k) => k.romaji !== target.romaji)).slice(0, 3);
  const reverse = Math.random() < 0.35;

  if (reverse) {
    return {
      tag: script === 'hiragana' ? 'Hiragana' : 'Katakana',
      prompt: target.romaji,
      sub: `Pick the ${script} for "${target.romaji}"`,
      answer: target.char,
      choices: shuffle([target, ...distractors]).map((k) => k.char),
      explanation: `"${target.romaji}" is written ${target.char}.`,
      audio: target.char
    };
  }

  return {
    tag: script === 'hiragana' ? 'Hiragana' : 'Katakana',
    prompt: target.char,
    sub: 'How do you read this character?',
    answer: target.romaji,
    choices: shuffle([target, ...distractors]).map((k) => k.romaji),
    explanation: `${target.char} is read "${target.romaji}".`,
    audio: target.char
  };
}

function buildKanjiQuestion() {
  const target = IMPORTANT_KANJI[Math.floor(Math.random() * IMPORTANT_KANJI.length)];
  const distractors = shuffle(IMPORTANT_KANJI.filter((k) => k.char !== target.char)).slice(0, 3);
  return {
    tag: 'Important Kanji',
    prompt: target.char,
    sub: `Reading: ${target.reading}`,
    answer: target.meaning,
    choices: shuffle([target, ...distractors]).map((k) => k.meaning),
    explanation: `${target.char} (${target.reading}) = ${target.meaning} • e.g. ${target.exampleJa} (${target.exampleKana}: ${target.exampleEn})`,
    audio: target.exampleJa
  };
}

function buildGrammarQuestion(poolItem) {
  return {
    tag: 'Grammar Type',
    prompt: poolItem.prompt,
    sub: poolItem.hint,
    answer: poolItem.answer,
    choices: shuffle(poolItem.choices),
    explanation: poolItem.explanation,
    audio: poolItem.audio
  };
}

function startQuiz(typeId) {
  if (timerInterval) clearInterval(timerInterval);
  const questions = [];
  const grammarPool = shuffle(GRAMMAR_QUESTIONS);

  for (let i = 0; i < 10; i++) {
    if (typeId === 'hiragana') questions.push(buildKanaQuestion('hiragana'));
    else if (typeId === 'katakana') questions.push(buildKanaQuestion('katakana'));
    else if (typeId === 'kanji') questions.push(buildKanjiQuestion());
    else if (typeId === 'grammar') questions.push(buildGrammarQuestion(grammarPool[i % grammarPool.length]));
    else {
      const pick = i % 4;
      if (pick === 0) questions.push(buildKanaQuestion('hiragana'));
      else if (pick === 1) questions.push(buildKanaQuestion('katakana'));
      else if (pick === 2) questions.push(buildKanjiQuestion());
      else questions.push(buildGrammarQuestion(grammarPool[i % grammarPool.length]));
    }
  }

  activeSession = {
    typeId,
    title: QUIZ_TYPES.find((t) => t.id === typeId)?.title || 'Quick Quiz',
    questions,
    index: 0,
    score: 0,
    selected: null,
    startedAt: Date.now(),
    elapsedSec: 0,
    done: false
  };
}

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function renderQuizView(container, ctx) {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  if (!activeSession) {
    const best = getState().quizBestScores || {};
    container.innerHTML = `
      <div class="card">
        <strong>2–3 Min Quick Quizzes</strong>
        <p class="muted" style="margin:4px 0 0;">
          Fast 10-question sprints to refresh alphabets, essential kanji, and grammar patterns.
        </p>
      </div>
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${QUIZ_TYPES.map((q) => {
          const b = best[q.id];
          return `
            <div class="card" style="cursor:pointer;" data-start-quiz="${q.id}">
              <div class="row-between">
                <div style="display:flex; align-items:center; gap:10px;">
                  <span class="brand-mark" style="width:38px; height:38px; font-size:1.1rem;">${q.icon}</span>
                  <div>
                    <div style="font-weight:700;">${q.title}</div>
                    <div class="muted" style="font-size:0.8rem;">${q.desc}</div>
                  </div>
                </div>
                ${b ? `<span class="topic-pill">Best ${b.score}/${b.total}</span>` : `<span class="btn btn-soft btn-sm">Start</span>`}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('[data-start-quiz]').forEach((card) => {
      card.onclick = () => {
        startQuiz(card.dataset.startQuiz);
        renderQuizView(container, ctx);
        const firstAudio = activeSession.questions[0]?.audio;
        if (firstAudio) speakJapanese(firstAudio);
      };
    });
    return;
  }

  if (activeSession.done) {
    const total = activeSession.questions.length;
    const elapsed = formatTime(activeSession.elapsedSec);
    container.innerHTML = `
      <div class="card" style="text-align:center; padding:26px 16px;">
        <div style="font-size:2.2rem;">${activeSession.score >= 8 ? '🎉' : '💪'}</div>
        <h2 style="margin:8px 0 4px;">${activeSession.title} Complete!</h2>
        <div style="font-size:1.5rem; font-weight:700; color:var(--primary); margin:8px 0;">
          ${activeSession.score} / ${total}
        </div>
        <div class="muted">Time: ${elapsed}</div>
        <div class="grade-row" style="margin-top:16px;">
          <button class="btn btn-outline" id="btn-quiz-hub">All Quizzes</button>
          <button class="btn btn-primary" id="btn-quiz-retry">Play Again</button>
        </div>
      </div>
    `;

    container.querySelector('#btn-quiz-hub').onclick = () => {
      activeSession = null;
      renderQuizView(container, ctx);
    };
    container.querySelector('#btn-quiz-retry').onclick = () => {
      startQuiz(activeSession.typeId);
      renderQuizView(container, ctx);
    };
    return;
  }

  const q = activeSession.questions[activeSession.index];
  const total = activeSession.questions.length;
  const pct = Math.round(((activeSession.index + 1) / total) * 100);

  container.innerHTML = `
    <div class="session-strip">
      <button class="btn btn-outline btn-sm" id="btn-quiz-exit">✕</button>
      <span>${activeSession.index + 1}/${total}</span>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <span id="quiz-timer">${formatTime(activeSession.elapsedSec)}</span>
    </div>

    <div class="card">
      <div class="row-between">
        <span class="topic-pill">${q.tag}</span>
        ${q.audio ? `<button class="btn btn-soft btn-sm" id="btn-quiz-audio">🔊 Listen</button>` : ''}
      </div>

      <div style="text-align:center; padding:20px 8px;">
        <div class="jp" style="font-size:2.1rem; font-weight:700; line-height:1.35;">${q.prompt}</div>
        <div class="muted" style="margin-top:6px;">${q.sub}</div>
      </div>

      <div style="display:grid; grid-template-columns:1fr; gap:8px;">
        ${q.choices.map((choice) => {
          let cls = 'btn btn-outline quiz-choice';
          if (activeSession.selected !== null) {
            if (choice === q.answer) cls = 'btn quiz-choice correct';
            else if (choice === activeSession.selected) cls = 'btn quiz-choice wrong';
          }
          return `<button class="${cls}" data-choice="${choice.replace(/"/g, '&quot;')}" ${activeSession.selected !== null ? 'disabled' : ''}>${choice}</button>`;
        }).join('')}
      </div>

      ${activeSession.selected !== null ? `
        <div class="card-muted" style="margin-top:12px;">
          <strong>${activeSession.selected === q.answer ? '✓ Correct!' : `✗ Answer: ${q.answer}`}</strong>
          <div class="muted" style="margin-top:4px;">${q.explanation}</div>
        </div>
        <button class="btn btn-primary btn-block" id="btn-quiz-next" style="margin-top:10px;">
          ${activeSession.index + 1 >= total ? 'See Results →' : 'Next Question →'}
        </button>
      ` : ''}
    </div>
  `;

  timerInterval = setInterval(() => {
    if (!activeSession || activeSession.done) return;
    activeSession.elapsedSec = Math.floor((Date.now() - activeSession.startedAt) / 1000);
    const el = container.querySelector('#quiz-timer');
    if (el) el.textContent = formatTime(activeSession.elapsedSec);
  }, 1000);

  container.querySelector('#btn-quiz-exit').onclick = () => {
    activeSession = null;
    renderQuizView(container, ctx);
  };

  const audioBtn = container.querySelector('#btn-quiz-audio');
  if (audioBtn) {
    audioBtn.onclick = () => speakJapanese(q.audio);
  }

  container.querySelectorAll('[data-choice]').forEach((btn) => {
    btn.onclick = () => {
      activeSession.selected = btn.dataset.choice;
      if (activeSession.selected === q.answer) {
        activeSession.score += 1;
      }
      if (q.audio) speakJapanese(q.audio);
      renderQuizView(container, ctx);
    };
  });

  const nextBtn = container.querySelector('#btn-quiz-next');
  if (nextBtn) {
    nextBtn.onclick = () => {
      if (activeSession.index + 1 >= total) {
        activeSession.done = true;
        recordQuizScore(activeSession.typeId, activeSession.score, total);
        ctx.updateHeaderStats();
      } else {
        activeSession.index += 1;
        activeSession.selected = null;
        const nextAudio = activeSession.questions[activeSession.index]?.audio;
        if (nextAudio) speakJapanese(nextAudio);
      }
      renderQuizView(container, ctx);
    };
  }
}
