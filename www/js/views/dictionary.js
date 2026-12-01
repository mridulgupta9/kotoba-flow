import { kanaToRomaji } from '../data/kana.js';
import { getAllVocab, getWordProgress, addWordToQueue } from '../storage.js';
import { speakJapanese } from '../speech.js';

let lastQuery = '';
let lastResults = [];
let usedOffline = false;
const IS_LOCAL_SERVER = location.hostname === 'localhost' || location.hostname === '127.0.0.1';

export function renderDictionaryView(container, ctx) {
  container.innerHTML = `
    <div class="card" style="display:flex; flex-direction:column; gap:10px;">
      <strong>English → Japanese Lookup</strong>
      <div class="type-fallback" style="margin-top:0;">
        <input id="dict-query" class="input" type="search" placeholder="Search English or Japanese (e.g. hungry, station)..." value="${lastQuery}" />
        <button id="btn-dict-search" class="btn btn-primary btn-sm">Search</button>
      </div>
      <div class="filter-pills">
        ${['hungry', 'train station', 'delicious', 'tired', 'weekend'].map((q) => `
          <button class="pill" data-quick="${q}">${q}</button>
        `).join('')}
      </div>
    </div>
    <div id="dict-results"></div>
  `;

  const input = container.querySelector('#dict-query');
  const resultsEl = container.querySelector('#dict-results');

  const runSearch = async (q) => {
    const query = q.trim();
    if (!query) return;
    lastQuery = query;
    resultsEl.innerHTML = `<div class="card muted" style="text-align:center;">Searching dictionary...</div>`;

    try {
      if (!IS_LOCAL_SERVER) throw new Error('Static hosting mode');
      const res = await fetch(`/api/jisho?keyword=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error('Jisho proxy unavailable');
      const json = await res.json();
      if (!json.data) throw new Error('No data');
      usedOffline = false;
      lastResults = json.data.slice(0, 12).map((entry, idx) => {
        const jp = entry.japanese?.[0] || {};
        const kana = jp.reading || jp.word || '';
        const kanji = jp.word || kana;
        const english = (entry.senses?.[0]?.english_definitions || []).slice(0, 4).join('; ');
        const pos = (entry.senses?.[0]?.parts_of_speech || [])[0] || '';
        const jlpt = (entry.jlpt || [])[0]?.toUpperCase() || '';
        return {
          id: `jisho-${entry.slug || idx}-${kana}`,
          kanji,
          kana,
          romaji: kanaToRomaji(kana),
          english,
          pos,
          jlpt
        };
      });
    } catch {
      usedOffline = true;
      const lower = query.toLowerCase();
      lastResults = getAllVocab().filter((w) =>
        (w.english || '').toLowerCase().includes(lower) ||
        (w.romaji || '').toLowerCase().includes(lower) ||
        (w.kanji || '').includes(query) ||
        (w.kana || '').includes(query)
      );
    }

    renderResults(resultsEl, ctx);
  };

  container.querySelector('#btn-dict-search').onclick = () => runSearch(input.value);
  input.onkeydown = (e) => {
    if (e.key === 'Enter') runSearch(input.value);
  };
  container.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.onclick = () => {
      input.value = btn.dataset.quick;
      runSearch(btn.dataset.quick);
    };
  });

  if (lastResults.length || lastQuery) {
    renderResults(resultsEl, ctx);
  }
}

function renderResults(resultsEl, ctx) {
  if (!lastResults.length) {
    resultsEl.innerHTML = `<div class="card muted" style="text-align:center;">No results found for "${lastQuery}".</div>`;
    return;
  }

  resultsEl.innerHTML = `
    ${usedOffline ? `<div class="muted" style="margin-bottom:6px;">Built-in dictionary — add any custom words in Vocab → + Import.</div>` : ''}
    <div class="card">
      ${lastResults.map((item, idx) => {
        const inQueue = Boolean(getWordProgress(item.id));
        return `
          <div class="word-item">
            <div>
              <div class="word-head">
                ${item.kanji}
                ${item.kana && item.kana !== item.kanji ? `<span class="word-reading">${item.kana}</span>` : ''}
              </div>
              <div class="word-reading">${item.romaji} ${item.jlpt ? `• ${item.jlpt}` : ''}</div>
              <div class="word-meaning">${item.english}</div>
              ${item.pos ? `<div class="muted" style="font-size:0.75rem;">${item.pos}</div>` : ''}
            </div>
            <div style="display:flex; flex-direction:column; gap:6px; align-items:flex-end;">
              <button class="icon-btn" data-say="${item.kana || item.kanji}" title="Listen">🔊</button>
              <button class="btn btn-sm ${inQueue ? 'btn-soft' : 'btn-primary'}" data-add-idx="${idx}" ${inQueue ? 'disabled' : ''}>
                ${inQueue ? 'In Queue ✓' : '+ Add'}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  resultsEl.querySelectorAll('[data-say]').forEach((btn) => {
    btn.onclick = () => speakJapanese(btn.dataset.say);
  });

  resultsEl.querySelectorAll('[data-add-idx]').forEach((btn) => {
    btn.onclick = () => {
      const item = lastResults[Number(btn.dataset.addIdx)];
      if (!item) return;
      addWordToQueue(item);
      ctx.updateHeaderStats();
      ctx.showToast(`Added "${item.kanji}" to your learning queue!`);
      renderResults(resultsEl, ctx);
    };
  });
}
