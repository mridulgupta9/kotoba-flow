import { SPEAK_PROMPTS } from '../data/prompts.js';
import { GRAMMAR_LESSONS } from '../data/grammar.js';
import { kanaToRomaji } from '../data/kana.js';
import {
  getState,
  getDueWords,
  gradeWord,
  recordSpokenPractice,
  isGrammarLearned,
  getDailyProgress,
  getShareSummaryText
} from '../storage.js';
import {
  speakJapanese,
  startListening,
  comparePronunciation,
  isSpeechRecognitionSupported,
  toHiragana
} from '../speech.js';
import { generateAiQuestion, evaluatePronunciationWithAudio } from '../gemini.js';

let sessionPrompts = [];
let sessionIndex = 0;
let currentAnswer = null;
let showHint = false;
let showEnglish = false;
let activeRecorder = null;
let lastAudioUrl = null;
let aiFeedbackText = '';
let queuedGrammarFilter = null;

export function queueGrammarPractice(grammarId) {
  queuedGrammarFilter = grammarId;
  sessionPrompts = [];
  sessionIndex = 0;
}

function buildSessionQueue() {
  if (queuedGrammarFilter) {
    const filtered = SPEAK_PROMPTS.filter((p) => p.grammarIds.includes(queuedGrammarFilter));
    queuedGrammarFilter = null;
    if (filtered.length) return filtered.slice(0, 5);
  }

  const dueIds = new Set(getDueWords().map((w) => w.id));
  const scored = SPEAK_PROMPTS.map((p) => {
    const overlap = (p.vocabIds || []).filter((id) => dueIds.has(id)).length;
    return { p, score: overlap * 10 + Math.random() * 3 };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 6).map((x) => x.p);
}

export function renderSpeakView(container, ctx) {
  if (!sessionPrompts.length) {
    sessionPrompts = buildSessionQueue();
    sessionIndex = 0;
  }

  const state = getState();
  const prompt = sessionPrompts[sessionIndex % sessionPrompts.length];
  const scriptMode = state.settings.scriptMode;
  const showKana = scriptMode === 'romaji' || scriptMode === 'adaptive';
  const showRomaji = scriptMode === 'romaji';
  const hasGemini = Boolean(state.settings.geminiApiKey);
  const progressPct = Math.round(((sessionIndex + 1) / sessionPrompts.length) * 100);
  const daily = getDailyProgress();

  const grammarBadgesHtml = (prompt.grammarIds || [])
    .map((gid) => {
      const lesson = GRAMMAR_LESSONS.find((g) => g.id === gid);
      if (!lesson) return '';
      const learned = isGrammarLearned(gid);
      return `<button class="grammar-chip ${learned ? 'is-learned' : 'is-new'}" data-grammar="${gid}">
        ${learned ? '✓' : '+ New Grammar:'} ${lesson.pattern}
      </button>`;
    })
    .join('');

  container.innerHTML = `
    <div class="card daily-win-card">
      <div class="row-between">
        <strong style="font-size:0.86rem;">
          ${daily.allDone ? '🎉 Today’s 3-Min Win Complete!' : `🔥 Today’s 3-Min Win (${daily.completedCount}/3)`}
        </strong>
        <button class="btn btn-outline btn-sm" id="btn-share-daily">📤 Share</button>
      </div>
      <div class="daily-pills">
        <span class="daily-pill ${daily.spoken >= daily.spokenGoal ? 'done' : ''}">
          ${daily.spoken >= daily.spokenGoal ? '✓' : '🎙'} Speak ${Math.min(daily.spoken, daily.spokenGoal)}/${daily.spokenGoal}
        </span>
        <button class="daily-pill ${daily.reviewed >= daily.reviewedGoal ? 'done' : ''}" data-jump="vocab">
          ${daily.reviewed >= daily.reviewedGoal ? '✓' : '🗂'} Vocab ${Math.min(daily.reviewed, daily.reviewedGoal)}/${daily.reviewedGoal}
        </button>
        <button class="daily-pill ${daily.quizzes >= daily.quizzesGoal ? 'done' : ''}" data-jump="quiz">
          ${daily.quizzes >= daily.quizzesGoal ? '✓' : '⚡'} Quiz ${Math.min(daily.quizzes, daily.quizzesGoal)}/${daily.quizzesGoal}
        </button>
      </div>
    </div>

    <div class="session-strip">
      <span>5-Min Speak (${sessionIndex + 1}/${sessionPrompts.length})</span>
      <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>
      ${ctx.autoDripped > 0 ? `<span class="topic-pill">+${ctx.autoDripped} new</span>` : ''}
    </div>

    <div class="card">
      <div class="question-meta">
        <span class="topic-pill">${prompt.topic}${prompt.isAi ? ' • AI' : ''}</span>
        <div class="audio-controls">
          <button class="btn btn-soft btn-sm" id="btn-play-normal">🔊 Listen</button>
          <button class="btn btn-outline btn-sm" id="btn-play-slow">🐢 0.75×</button>
          ${hasGemini ? `<button class="btn btn-outline btn-sm" id="btn-ai-question">✨ AI Q</button>` : ''}
        </div>
      </div>

      <div class="question-ja">${prompt.questionJa}</div>
      ${showKana && prompt.questionKana !== prompt.questionJa ? `<div class="question-kana">${prompt.questionKana}</div>` : ''}
      ${showRomaji ? `<div class="question-romaji">${prompt.questionRomaji}</div>` : ''}

      <div class="audio-controls" style="margin-top: 10px;">
        <button class="btn btn-outline btn-sm" id="btn-toggle-hint">${showHint ? 'Hide Hint' : '💡 Hint'}</button>
        <button class="btn btn-outline btn-sm" id="btn-toggle-en">${showEnglish ? 'Hide Meaning' : '🇬🇧 Meaning'}</button>
      </div>

      ${showHint ? `<div class="question-en"><strong>Hint:</strong> ${prompt.hintJa} — ${prompt.hintEn}</div>` : ''}
      ${showEnglish ? `<div class="question-en">${prompt.questionEn}</div>` : ''}

      ${grammarBadgesHtml ? `<div class="grammar-chips">${grammarBadgesHtml}</div>` : ''}
    </div>

    <div class="card">
      <div class="mic-zone">
        <button id="btn-mic" class="mic-btn ${activeRecorder ? 'recording' : ''}" aria-label="Speak answer">
          ${activeRecorder ? '⏹' : '🎙'}
        </button>
        <div id="mic-status" class="muted">
          ${activeRecorder ? 'Listening in Japanese... tap to finish' : (isSpeechRecognitionSupported() ? 'Tap mic & answer in Japanese' : 'Mic speech-to-text unavailable — type below')}
        </div>
        <div id="interim-text" class="jp" style="font-weight:600; min-height:20px;"></div>
      </div>

      <div class="type-fallback">
        <input id="input-typed-answer" class="input jp" type="text" placeholder="Or type Japanese / romaji answer..." />
        <button id="btn-submit-typed" class="btn btn-primary btn-sm">Check</button>
      </div>
    </div>

    <div id="answer-feedback-slot"></div>
  `;

  // Wire buttons
  container.querySelector('#btn-share-daily').onclick = async () => {
    const text = getShareSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: 'KotobaFlow', text });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      ctx.showToast('Copied today’s score! Send it to your friend.');
    } catch {
      ctx.showToast(text);
    }
  };
  container.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.onclick = () => ctx.switchTab && ctx.switchTab(btn.dataset.jump);
  });

  container.querySelector('#btn-play-normal').onclick = () => speakJapanese(prompt.questionJa);
  container.querySelector('#btn-play-slow').onclick = () => speakJapanese(prompt.questionJa, 0.7);
  container.querySelector('#btn-toggle-hint').onclick = () => {
    showHint = !showHint;
    renderSpeakView(container, ctx);
  };
  container.querySelector('#btn-toggle-en').onclick = () => {
    showEnglish = !showEnglish;
    renderSpeakView(container, ctx);
  };

  container.querySelectorAll('[data-grammar]').forEach((btn) => {
    btn.onclick = () => ctx.openGrammarModal(btn.dataset.grammar, () => renderSpeakView(container, ctx));
  });

  const aiBtn = container.querySelector('#btn-ai-question');
  if (aiBtn) {
    aiBtn.onclick = async () => {
      aiBtn.disabled = true;
      aiBtn.textContent = '✨ Generating...';
      try {
        const aiPrompt = await generateAiQuestion(
          state.settings.geminiApiKey,
          state.settings.geminiModel,
          getDueWords(),
          state.grammarLearned
        );
        sessionPrompts.splice(sessionIndex, 0, aiPrompt);
        currentAnswer = null;
        aiFeedbackText = '';
        showHint = false;
        showEnglish = false;
        renderSpeakView(container, ctx);
        speakJapanese(aiPrompt.questionJa);
      } catch (err) {
        ctx.showToast(err.message);
        aiBtn.disabled = false;
        aiBtn.textContent = '✨ AI Q';
      }
    };
  }

  container.querySelector('#btn-mic').onclick = async () => {
    if (activeRecorder) {
      activeRecorder.stop();
      return;
    }
    const interimEl = container.querySelector('#interim-text');
    const statusEl = container.querySelector('#mic-status');
    const micBtn = container.querySelector('#btn-mic');

    try {
      activeRecorder = startListening({
        onInterim: (txt) => {
          interimEl.textContent = txt;
        }
      });
      micBtn.classList.add('recording');
      micBtn.textContent = '⏹';
      statusEl.textContent = 'Listening in Japanese... tap to finish';

      const result = await activeRecorder.promise;
      activeRecorder = null;
      handleUserAnswer(result.transcript, result.audioBlob, prompt, container, ctx);
    } catch (err) {
      activeRecorder = null;
      micBtn.classList.remove('recording');
      micBtn.textContent = '🎙';
      statusEl.textContent = err.message;
    }
  };

  const typedInput = container.querySelector('#input-typed-answer');
  const submitTyped = () => {
    const val = typedInput.value.trim();
    if (!val) return;
    handleUserAnswer(val, null, prompt, container, ctx);
  };
  container.querySelector('#btn-submit-typed').onclick = submitTyped;
  typedInput.onkeydown = (e) => {
    if (e.key === 'Enter') submitTyped();
  };

  if (currentAnswer) {
    renderFeedbackCard(container.querySelector('#answer-feedback-slot'), prompt, container, ctx);
  }
}

function handleUserAnswer(transcript, audioBlob, prompt, container, ctx) {
  if (lastAudioUrl) URL.revokeObjectURL(lastAudioUrl);
  lastAudioUrl = audioBlob ? URL.createObjectURL(audioBlob) : null;
  aiFeedbackText = '';

  const comparison = comparePronunciation(
    transcript,
    prompt.sampleAnswerKana,
    prompt.expectedKeywordsKana || []
  );

  currentAnswer = {
    transcript,
    audioBlob,
    comparison
  };
  recordSpokenPractice();
  renderSpeakView(container, ctx);
}

function renderFeedbackCard(slot, prompt, container, ctx) {
  if (!slot || !currentAnswer) return;
  const { transcript, audioBlob, comparison } = currentAnswer;
  const { score, diffTokens, feedbackTips } = comparison;
  const state = getState();
  const hasGemini = Boolean(state.settings.geminiApiKey);
  const scoreClass = score >= 75 ? 'score-high' : score >= 45 ? 'score-mid' : 'score-low';

  const diffHtml = diffTokens
    .map((t) => `<span class="${t.ok ? 'diff-ok' : 'diff-miss'}">${t.char}</span>`)
    .join('');

  slot.innerHTML = `
    <div class="card feedback-card">
      <div class="row-between">
        <strong>Pronunciation & Check</strong>
        <span class="score-badge ${scoreClass}">${score}% match</span>
      </div>

      <div style="margin-top:10px;">
        <div class="muted">You said:</div>
        <div class="jp notranslate" translate="no" style="font-size:1.1rem; font-weight:600;">${transcript || '(nothing detected)'}</div>
        ${transcript ? `<div class="muted notranslate" translate="no">${kanaToRomaji(toHiragana(transcript))}</div>` : ''}
      </div>

      <div style="margin-top:10px;">
        <div class="muted">Sample answer comparison:</div>
        <div class="diff-line notranslate" translate="no">${diffHtml}</div>
        <div class="jp notranslate" translate="no" style="font-size:0.95rem;">${prompt.sampleAnswerJa}</div>
        <div class="muted">${prompt.sampleAnswerRomaji} — ${prompt.sampleAnswerEn}</div>
      </div>

      <ul class="tip-list">
        ${feedbackTips.map((t) => `<li>${t}</li>`).join('')}
      </ul>

      <div class="shadow-row">
        ${lastAudioUrl ? `<button class="btn btn-outline btn-sm" id="btn-play-mine">▶ My Voice</button>` : ''}
        <button class="btn btn-soft btn-sm" id="btn-play-model">🔊 Model Answer</button>
        ${hasGemini ? `<button class="btn btn-outline btn-sm" id="btn-ai-coach">✨ AI Audio Coach</button>` : ''}
      </div>

      ${aiFeedbackText ? `<div class="card-muted" style="margin-top:10px; white-space:pre-line; font-size:0.86rem;">${aiFeedbackText}</div>` : ''}

      <div class="grade-row">
        <button class="btn btn-outline" id="btn-next-again">Needs Practice</button>
        <button class="btn btn-green" id="btn-next-good">Got It → Next</button>
      </div>
    </div>
  `;

  const playMine = slot.querySelector('#btn-play-mine');
  if (playMine && lastAudioUrl) {
    playMine.onclick = () => {
      const audio = new Audio(lastAudioUrl);
      audio.play();
    };
  }

  slot.querySelector('#btn-play-model').onclick = () => speakJapanese(prompt.sampleAnswerJa);

  const aiCoachBtn = slot.querySelector('#btn-ai-coach');
  if (aiCoachBtn) {
    aiCoachBtn.onclick = async () => {
      aiCoachBtn.disabled = true;
      aiCoachBtn.textContent = '✨ Listening...';
      try {
        aiFeedbackText = await evaluatePronunciationWithAudio(
          state.settings.geminiApiKey,
          state.settings.geminiModel,
          audioBlob,
          prompt.questionJa,
          prompt.sampleAnswerJa,
          transcript
        );
        renderFeedbackCard(slot, prompt, container, ctx);
      } catch (err) {
        ctx.showToast(err.message);
        aiCoachBtn.disabled = false;
        aiCoachBtn.textContent = '✨ AI Audio Coach';
      }
    };
  }

  const advance = (quality) => {
    (prompt.vocabIds || []).forEach((vid) => gradeWord(vid, quality));
    currentAnswer = null;
    aiFeedbackText = '';
    showHint = false;
    showEnglish = false;
    sessionIndex = (sessionIndex + 1) % sessionPrompts.length;
    ctx.updateHeaderStats();
    renderSpeakView(container, ctx);
    speakJapanese(sessionPrompts[sessionIndex].questionJa);
  };

  slot.querySelector('#btn-next-again').onclick = () => advance('again');
  slot.querySelector('#btn-next-good').onclick = () => advance('good');
}
