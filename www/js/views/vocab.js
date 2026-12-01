import { kanaToRomaji } from '../data/kana.js';
import {
  getState,
  getAllVocab,
  getDueWords,
  getTrickyWords,
  gradeWord,
  addWordToQueue,
  resetWordProgress,
  removeCustomWord,
  getWordDisplayMode
} from '../storage.js';
import { speakJapanese } from '../speech.js';

let subTab = 'review'; // 'review' | 'vault' | 'import'
let vaultFilter = 'all'; // 'all' | 'learning' | 'mastered' | 'recent' | 'tricky'
let vaultQuery = '';
let reviewRevealed = false;
let currentReviewId = null;

export function renderVocabView(container, ctx) {
  container.innerHTML = `
    <div class="seg-tabs">
      <button class="seg-btn ${subTab === 'review' ? 'active' : ''}" data-sub="review">Quick Review</button>
      <button class="seg-btn ${subTab === 'vault' ? 'active' : ''}" data-sub="vault">Word Vault</button>
      <button class="seg-btn ${subTab === 'import' ? 'active' : ''}" data-sub="import">+ Import</button>
    </div>
    <div id="vocab-sub-body"></div>
  `;

  container.querySelectorAll('[data-sub]').forEach((btn) => {
    btn.onclick = () => {
      subTab = btn.dataset.sub;
      renderVocabView(container, ctx);
    };
  });

  const body = container.querySelector('#vocab-sub-body');
  if (subTab === 'review') renderReview(body, container, ctx);
  else if (subTab === 'vault') renderVault(body, container, ctx);
  else renderImport(body, container, ctx);
}

function renderReview(body, rootContainer, ctx) {
  const due = getDueWords();
  if (!due.length) {
    body.innerHTML = `
      <div class="card" style="text-align:center; padding:28px 16px;">
        <div style="font-size:2rem;">🎋</div>
        <h3 style="margin:8px 0 4px;">All caught up!</h3>
        <p class="muted">Your due words are reviewed. Head to Speak mode or look up a new word to add.</p>
      </div>
    `;
    return;
  }

  if (!currentReviewId || !due.some((w) => w.id === currentReviewId)) {
    currentReviewId = due[0].id;
    reviewRevealed = false;
  }

  const word = due.find((w) => w.id === currentReviewId) || due[0];
  const display = getWordDisplayMode(word.id);

  body.innerHTML = `
    <div class="card">
      <div class="row-between">
        <span class="topic-pill">${due.length} due</span>
        <button class="btn btn-soft btn-sm" id="btn-rev-audio">🔊 Listen</button>
      </div>

      <div style="text-align:center; padding:22px 8px;">
        <div class="jp" style="font-size:2rem; font-weight:700;">${word.kanji || word.kana}</div>
        ${display.showKana && word.kanji !== word.kana ? `<div class="jp muted" style="font-size:1.1rem;">${word.kana}</div>` : ''}
        ${display.showRomaji ? `<div class="word-reading" style="margin-top:4px;">${word.romaji || kanaToRomaji(word.kana)}</div>` : ''}
        ${word.pitchHint ? `<div class="muted" style="font-size:0.75rem; margin-top:4px;">Pitch: ${word.pitchHint}</div>` : ''}
      </div>

      ${reviewRevealed ? `
        <div class="card-muted">
          <div style="font-weight:700; font-size:1.05rem;">${word.english}</div>
          ${word.exampleJa ? `<div class="jp" style="margin-top:8px;">${word.exampleJa}</div>` : ''}
          ${word.exampleEn ? `<div class="muted">${word.exampleEn}</div>` : ''}
        </div>
        <div class="audio-controls" style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:12px;">
          <button class="btn btn-outline" data-grade="again">Again</button>
          <button class="btn btn-primary" data-grade="good">Good</button>
          <button class="btn btn-green" data-grade="easy">Easy</button>
        </div>
      ` : `
        <button class="btn btn-primary btn-block" id="btn-reveal-card">Show Meaning & Example</button>
      `}
    </div>
  `;

  body.querySelector('#btn-rev-audio').onclick = () => speakJapanese(word.kana || word.kanji);
  const revealBtn = body.querySelector('#btn-reveal-card');
  if (revealBtn) {
    revealBtn.onclick = () => {
      reviewRevealed = true;
      renderReview(body, rootContainer, ctx);
    };
  }

  body.querySelectorAll('[data-grade]').forEach((btn) => {
    btn.onclick = () => {
      gradeWord(word.id, btn.dataset.grade);
      currentReviewId = null;
      reviewRevealed = false;
      ctx.updateHeaderStats();
      renderReview(body, rootContainer, ctx);
    };
  });
}

function renderVault(body, rootContainer, ctx) {
  const state = getState();
  const all = getAllVocab();
  const trickyIds = new Set(getTrickyWords().map((w) => w.id));

  let filtered = all.filter((w) => {
    const p = state.vocabProgress[w.id];
    if (vaultFilter === 'learning') return p && p.status === 'learning';
    if (vaultFilter === 'mastered') return p && p.status === 'mastered';
    if (vaultFilter === 'recent') return Boolean(p);
    if (vaultFilter === 'tricky') return trickyIds.has(w.id);
    return true;
  });

  if (vaultFilter === 'recent') {
    filtered.sort((a, b) => (state.vocabProgress[b.id]?.addedAt || 0) - (state.vocabProgress[a.id]?.addedAt || 0));
  }

  if (vaultQuery.trim()) {
    const q = vaultQuery.toLowerCase();
    filtered = filtered.filter((w) =>
      (w.kanji || '').toLowerCase().includes(q) ||
      (w.kana || '').toLowerCase().includes(q) ||
      (w.romaji || '').toLowerCase().includes(q) ||
      (w.english || '').toLowerCase().includes(q)
    );
  }

  body.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
      <input id="vault-search" class="input" type="search" placeholder="Filter your words..." value="${vaultQuery}" />
      <div class="filter-pills">
        ${['all', 'learning', 'mastered', 'recent', 'tricky'].map((f) => `
          <button class="pill ${vaultFilter === f ? 'active' : ''}" data-filter="${f}">
            ${f[0].toUpperCase() + f.slice(1)}
          </button>
        `).join('')}
      </div>
      <div class="card">
        ${filtered.length ? filtered.slice(0, 80).map((w) => {
          const p = state.vocabProgress[w.id];
          const mastery = p ? p.mastery : 0;
          const dots = Array.from({ length: 5 }, (_, i) => `<span class="dot ${i < mastery ? 'filled' : ''}"></span>`).join('');
          return `
            <div class="word-item">
              <div>
                <div class="word-head">${w.kanji || w.kana} <span class="word-reading">${w.kana !== w.kanji ? w.kana : ''} (${w.romaji || kanaToRomaji(w.kana)})</span></div>
                <div class="word-meaning">${w.english}</div>
                <div class="mastery-dots">${dots}</div>
              </div>
              <div style="display:flex; gap:6px;">
                <button class="icon-btn" data-say="${w.kana || w.kanji}" title="Speak">🔊</button>
                ${p ? `<button class="icon-btn" data-reset="${w.id}" title="Practice again">↺</button>` : `<button class="icon-btn" data-add="${w.id}" title="Add to queue">+</button>`}
                ${w.isCustom ? `<button class="icon-btn" data-del="${w.id}" title="Delete">🗑</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : `<div class="muted" style="text-align:center; padding:18px 0;">No words match this filter yet.</div>`}
      </div>
    </div>
  `;

  const searchInput = body.querySelector('#vault-search');
  searchInput.oninput = (e) => {
    vaultQuery = e.target.value;
    renderVault(body, rootContainer, ctx);
    const nextInput = body.querySelector('#vault-search');
    nextInput.focus();
    nextInput.setSelectionRange(vaultQuery.length, vaultQuery.length);
  };

  body.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.onclick = () => {
      vaultFilter = btn.dataset.filter;
      renderVault(body, rootContainer, ctx);
    };
  });

  body.querySelectorAll('[data-say]').forEach((btn) => {
    btn.onclick = () => speakJapanese(btn.dataset.say);
  });
  body.querySelectorAll('[data-add]').forEach((btn) => {
    btn.onclick = () => {
      const w = all.find((x) => x.id === btn.dataset.add);
      if (w) addWordToQueue(w);
      ctx.showToast('Added to learning queue');
      renderVault(body, rootContainer, ctx);
    };
  });
  body.querySelectorAll('[data-reset]').forEach((btn) => {
    btn.onclick = () => {
      resetWordProgress(btn.dataset.reset);
      ctx.showToast('Reset to due now');
      renderVault(body, rootContainer, ctx);
    };
  });
  body.querySelectorAll('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      removeCustomWord(btn.dataset.del);
      ctx.updateHeaderStats();
      renderVault(body, rootContainer, ctx);
    };
  });
}

function renderImport(body, rootContainer, ctx) {
  body.innerHTML = `
    <div class="card" style="margin-top:10px; display:flex; flex-direction:column; gap:10px;">
      <div>
        <strong>Import Personal Word List</strong>
        <p class="muted" style="margin:4px 0 0;">
          Paste words from your JA Sensei notes, <em>Irodori</em> PDF, or a CSV. One per line:<br/>
          <code>日本語, kana, english</code> or <code>日本語 - english</code>
        </p>
      </div>
      <textarea id="import-textarea" class="input jp" placeholder="電車, でんしゃ, train&#10;おはようございます - Good morning"></textarea>
      <div class="row-between">
        <label class="btn btn-outline btn-sm" style="cursor:pointer;">
          📄 Load .csv/.txt
          <input id="import-file" type="file" accept=".csv,.txt" class="hidden" />
        </label>
        <button id="btn-do-import" class="btn btn-primary btn-sm">Import to My Queue</button>
      </div>
    </div>
  `;

  const ta = body.querySelector('#import-textarea');
  body.querySelector('#import-file').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    ta.value = await file.text();
  };

  body.querySelector('#btn-do-import').onclick = () => {
    const lines = ta.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let count = 0;
    for (const line of lines) {
      let kanji = '';
      let kana = '';
      let english = '';
      if (line.includes(',')) {
        const parts = line.split(',').map((s) => s.trim());
        if (parts.length >= 3) [kanji, kana, english] = parts;
        else if (parts.length === 2) {
          [kanji, english] = parts;
          kana = kanji;
        }
      } else if (line.includes(' - ')) {
        const parts = line.split(' - ').map((s) => s.trim());
        kanji = parts[0];
        kana = parts[0];
        english = parts.slice(1).join(' - ');
      }
      if (kanji && english) {
        addWordToQueue({
          id: `custom-${Date.now()}-${count}`,
          kanji,
          kana: kana || kanji,
          romaji: kanaToRomaji(kana || kanji),
          english,
          pos: 'custom',
          category: 'imported'
        });
        count++;
      }
    }

    if (count > 0) {
      ctx.updateHeaderStats();
      ctx.showToast(`Imported ${count} words into your queue!`);
      subTab = 'vault';
      vaultFilter = 'recent';
      renderVocabView(rootContainer, ctx);
    } else {
      ctx.showToast('Could not parse lines. Use "word, reading, meaning".');
    }
  };
}
