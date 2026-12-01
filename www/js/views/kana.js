import { HIRAGANA, KATAKANA } from '../data/kana.js';
import { speakJapanese } from '../speech.js';

export function buildKanaModalContent() {
  let script = 'hiragana';
  let quizTarget = null;
  let quizChoices = [];
  let quizStatus = '';

  function pickQuiz() {
    const pool = (script === 'hiragana' ? HIRAGANA : KATAKANA).filter((k) => k.char && k.type === 'basic');
    quizTarget = pool[Math.floor(Math.random() * pool.length)];
    const distractors = [];
    while (distractors.length < 3) {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      if (candidate.romaji !== quizTarget.romaji && !distractors.some((d) => d.romaji === candidate.romaji)) {
        distractors.push(candidate);
      }
    }
    quizChoices = [quizTarget, ...distractors].sort(() => Math.random() - 0.5);
    quizStatus = '';
  }

  function renderInto(modalBody) {
    const items = script === 'hiragana' ? HIRAGANA : KATAKANA;
    modalBody.innerHTML = `
      <div class="seg-tabs" style="grid-template-columns:repeat(2,1fr);">
        <button class="seg-btn ${script === 'hiragana' ? 'active' : ''}" data-ks="hiragana">Hiragana (あ)</button>
        <button class="seg-btn ${script === 'katakana' ? 'active' : ''}" data-ks="katakana">Katakana (ア)</button>
      </div>

      <div class="card-muted">
        <div class="row-between">
          <strong>Quick Refresher Quiz</strong>
          <button class="btn btn-soft btn-sm" id="btn-kana-quiz-new">${quizTarget ? 'Next' : 'Start Quiz'}</button>
        </div>
        ${quizTarget ? `
          <div style="text-align:center; padding:10px 0;">
            <div class="jp" style="font-size:2.4rem; font-weight:700;">${quizTarget.char}</div>
            <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-top:8px;">
              ${quizChoices.map((c) => `<button class="btn btn-outline btn-sm" data-k-ans="${c.romaji}">${c.romaji}</button>`).join('')}
            </div>
            ${quizStatus ? `<div style="margin-top:8px; font-weight:600;">${quizStatus}</div>` : ''}
          </div>
        ` : `<div class="muted" style="margin-top:4px;">Tap any character below to hear it, or start a quick quiz.</div>`}
      </div>

      <div class="kana-grid">
        ${items.map((k) => k.char ? `
          <button class="kana-cell" data-k-say="${k.char}">
            <span class="kana-char">${k.char}</span>
            <span class="kana-romaji">${k.romaji}</span>
          </button>
        ` : `<div></div>`).join('')}
      </div>
    `;

    modalBody.querySelectorAll('[data-ks]').forEach((btn) => {
      btn.onclick = () => {
        script = btn.dataset.ks;
        if (quizTarget) pickQuiz();
        renderInto(modalBody);
      };
    });

    modalBody.querySelector('#btn-kana-quiz-new').onclick = () => {
      pickQuiz();
      speakJapanese(quizTarget.char);
      renderInto(modalBody);
    };

    modalBody.querySelectorAll('[data-k-ans]').forEach((btn) => {
      btn.onclick = () => {
        if (btn.dataset.kAns === quizTarget.romaji) {
          quizStatus = `✓ Correct! "${quizTarget.char}" is ${quizTarget.romaji}`;
          speakJapanese(quizTarget.char);
        } else {
          quizStatus = `✗ That’s "${quizTarget.romaji}" — try again!`;
        }
        renderInto(modalBody);
      };
    });

    modalBody.querySelectorAll('[data-k-say]').forEach((btn) => {
      btn.onclick = () => speakJapanese(btn.dataset.kSay);
    });
  }

  return {
    title: 'Kana Refresher',
    html: '',
    wire(modalBody) {
      renderInto(modalBody);
    }
  };
}
