import { GRAMMAR_LESSONS } from '../data/grammar.js';
import { isGrammarLearned, toggleGrammarLearned } from '../storage.js';
import { speakJapanese } from '../speech.js';

export function renderGrammarView(container, ctx) {
  const learnedCount = GRAMMAR_LESSONS.filter((g) => isGrammarLearned(g.id)).length;
  const pct = Math.round((learnedCount / GRAMMAR_LESSONS.length) * 100);

  container.innerHTML = `
    <div class="card">
      <div class="row-between">
        <strong>Just-in-Time Grammar Library</strong>
        <span class="topic-pill">${learnedCount} / ${GRAMMAR_LESSONS.length}</span>
      </div>
      <div class="progress-track" style="margin-top:10px;">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
      <p class="muted" style="margin:8px 0 0;">
        Tap any pattern for a 60-second micro-lesson, or learn them naturally as they appear in Speak mode.
      </p>
    </div>

    <div style="display:flex; flex-direction:column; gap:10px;">
      ${GRAMMAR_LESSONS.map((g) => {
        const learned = isGrammarLearned(g.id);
        return `
          <div class="card" style="cursor:pointer;" data-open-grammar="${g.id}">
            <div class="row-between">
              <span class="jp" style="font-size:1.1rem; font-weight:700; color:var(--primary);">${g.pattern}</span>
              <span class="grammar-chip ${learned ? 'is-learned' : 'is-new'}">
                ${learned ? '✓ Learned' : 'New'}
              </span>
            </div>
            <div style="font-weight:600; margin-top:4px;">${g.title}</div>
            <div class="muted" style="margin-top:2px;">${g.shortMeaning}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  container.querySelectorAll('[data-open-grammar]').forEach((card) => {
    card.onclick = () => {
      ctx.openGrammarModal(card.dataset.openGrammar, () => renderGrammarView(container, ctx));
    };
  });
}

export function buildGrammarModalContent(grammarId, { onUpdate, onPractice }) {
  const g = GRAMMAR_LESSONS.find((x) => x.id === grammarId);
  if (!g) return { title: 'Grammar', html: '<p>Not found.</p>', wire: () => {} };
  const learned = isGrammarLearned(grammarId);

  const html = `
    <div>
      <span class="topic-pill">${g.level}</span>
      <h3 class="jp" style="margin:8px 0 4px; font-size:1.3rem;">${g.pattern}</h3>
      <div style="font-weight:600;">${g.title}</div>
    </div>

    <div class="card-muted">
      <strong>Pattern:</strong> <span class="jp">${g.formula}</span>
      <p style="margin:8px 0 0; font-size:0.9rem;">${g.explanation}</p>
    </div>

    <div style="font-size:0.86rem; background:var(--amber-soft); padding:10px 12px; border-radius:10px;">
      <strong>💡 Quick Tip:</strong> ${g.tip}
    </div>

    <div>
      <strong>Spoken Examples</strong>
      <div style="display:flex; flex-direction:column; gap:8px; margin-top:6px;">
        ${g.examples.map((ex, idx) => `
          <div class="card-muted row-between">
            <div>
              <div class="jp" style="font-weight:600;">${ex.ja}</div>
              <div class="muted">${ex.romaji} — ${ex.en}</div>
            </div>
            <button class="icon-btn" data-ex-say="${idx}">🔊</button>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="grade-row">
      <button id="btn-toggle-g-learned" class="btn ${learned ? 'btn-outline' : 'btn-green'}">
        ${learned ? 'Mark Unlearned' : '✓ Mark Learned'}
      </button>
      <button id="btn-practice-g" class="btn btn-primary">🎙 Practice in Speak</button>
    </div>
  `;

  return {
    title: '60-Second Grammar Lesson',
    html,
    wire(modalBody, closeModal) {
      modalBody.querySelectorAll('[data-ex-say]').forEach((btn) => {
        const ex = g.examples[Number(btn.dataset.exSay)];
        btn.onclick = () => speakJapanese(ex.ja);
      });
      modalBody.querySelector('#btn-toggle-g-learned').onclick = () => {
        toggleGrammarLearned(g.id);
        closeModal();
        if (onUpdate) onUpdate();
      };
      modalBody.querySelector('#btn-practice-g').onclick = () => {
        toggleGrammarLearned(g.id, true);
        closeModal();
        if (onPractice) onPractice(g.id);
      };
    }
  };
}
