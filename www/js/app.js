import {
  getState,
  initDefaultQueue,
  autoDripNewWords,
  updateSettings,
  exportBackupJson,
  importBackupJson
} from './storage.js';
import { getJapaneseVoices, speakJapanese } from './speech.js';
import { testGeminiKey } from './gemini.js';
import { renderSpeakView, queueGrammarPractice } from './views/speak.js';
import { renderVocabView } from './views/vocab.js';
import { renderQuizView } from './views/quiz.js';
import { renderDictionaryView } from './views/dictionary.js';
import { renderGrammarView, buildGrammarModalContent } from './views/grammar.js';
import { buildKanaModalContent } from './views/kana.js';

let activeTab = 'speak';
let autoDrippedCount = 0;

const mainView = document.getElementById('main-view');
const headerStreak = document.getElementById('header-streak');
const btnScriptToggle = document.getElementById('btn-script-toggle');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

function showToast(msg) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function updateHeaderStats() {
  const state = getState();
  const learnedCount = Object.values(state.vocabProgress).filter((p) => p.reps > 0).length;
  const totalQueued = Object.keys(state.vocabProgress).length;
  headerStreak.textContent = `${learnedCount}/${totalQueued} words • ${state.stats.streakDays}d streak`;

  const modeLabels = {
    adaptive: 'Adaptive',
    romaji: 'Romaji+',
    japanese: 'JP Only'
  };
  btnScriptToggle.textContent = modeLabels[state.settings.scriptMode] || 'Adaptive';
}

function openModal({ title, html, wire }) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalBackdrop.classList.remove('hidden');
  if (wire) wire(modalBody, closeModal);
}

function closeModal() {
  modalBackdrop.classList.add('hidden');
  modalBody.innerHTML = '';
}

function openGrammarModal(grammarId, onUpdate) {
  const modal = buildGrammarModalContent(grammarId, {
    onUpdate,
    onPractice: (gid) => {
      queueGrammarPractice(gid);
      switchTab('speak');
    }
  });
  openModal(modal);
}

function openSettingsModal() {
  const state = getState();
  const s = state.settings;
  const voices = getJapaneseVoices();

  const html = `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <div>
        <label style="font-weight:600; font-size:0.85rem;">Script Display</label>
        <select id="set-script" class="input" style="margin-top:4px;">
          <option value="adaptive" ${s.scriptMode === 'adaptive' ? 'selected' : ''}>Adaptive (fade Romaji as you master)</option>
          <option value="romaji" ${s.scriptMode === 'romaji' ? 'selected' : ''}>Always show Romaji + Kana</option>
          <option value="japanese" ${s.scriptMode === 'japanese' ? 'selected' : ''}>Japanese Only (Kanji/Kana)</option>
        </select>
      </div>

      <div>
        <label style="font-weight:600; font-size:0.85rem;">Japanese Voice</label>
        <div style="display:flex; gap:6px; margin-top:4px;">
          <select id="set-voice" class="input">
            <option value="">Auto (Default ja-JP)</option>
            ${voices.map((v) => `<option value="${v.name}" ${s.voiceName === v.name ? 'selected' : ''}>${v.name}</option>`).join('')}
          </select>
          <button id="btn-test-voice" class="btn btn-soft btn-sm">🔊</button>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label style="font-weight:600; font-size:0.85rem;">Speech Speed (${s.speechRate}×)</label>
          <input id="set-rate" class="input" type="range" min="0.6" max="1.2" step="0.05" value="${s.speechRate}" />
        </div>
        <div>
          <label style="font-weight:600; font-size:0.85rem;">Auto-New Words/Day</label>
          <input id="set-daily" class="input" type="number" min="1" max="20" value="${s.dailyNewLimit}" />
        </div>
      </div>

      <div class="card-muted">
        <strong>Optional AI Coach (Gemini API Key)</strong>
        <p class="muted" style="margin:4px 0 8px;">
          Free local mode works with no key. Add a Google AI Studio Gemini API key to unlock AI-generated Q&A and audio pronunciation coaching (stored only in your browser).
        </p>
        <input id="set-gemini-key" class="input" type="password" placeholder="AIza..." value="${s.geminiApiKey}" />
        <div style="display:flex; gap:8px; margin-top:8px;">
          <select id="set-gemini-model" class="input">
            <option value="gemini-2.5-flash" ${s.geminiModel === 'gemini-2.5-flash' ? 'selected' : ''}>gemini-2.5-flash</option>
            <option value="gemini-2.5-pro" ${s.geminiModel === 'gemini-2.5-pro' ? 'selected' : ''}>gemini-2.5-pro</option>
          </select>
          <button id="btn-test-gemini" class="btn btn-outline btn-sm">Test Key</button>
        </div>
      </div>

      <div class="row-between">
        <button id="btn-export-json" class="btn btn-outline btn-sm">⬇ Export Backup</button>
        <label class="btn btn-outline btn-sm" style="cursor:pointer;">
          ⬆ Import Backup
          <input id="input-import-json" type="file" accept=".json" class="hidden" />
        </label>
      </div>

      <button id="btn-save-settings" class="btn btn-primary btn-block">Save Settings</button>
    </div>
  `;

  openModal({
    title: 'Settings & AI Coach',
    html,
    wire(body, close) {
      body.querySelector('#btn-test-voice').onclick = () => {
        updateSettings({
          voiceName: body.querySelector('#set-voice').value,
          speechRate: Number(body.querySelector('#set-rate').value)
        });
        speakJapanese('こんにちは、今日も頑張りましょう！');
      };

      body.querySelector('#btn-test-gemini').onclick = async () => {
        const key = body.querySelector('#set-gemini-key').value.trim();
        const model = body.querySelector('#set-gemini-model').value;
        if (!key) return showToast('Enter an API key first.');
        try {
          const reply = await testGeminiKey(key, model);
          showToast(`Gemini connected: ${reply}`);
        } catch (err) {
          showToast(err.message);
        }
      };

      body.querySelector('#btn-export-json').onclick = () => {
        const blob = new Blob([exportBackupJson()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kotobaflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      };

      body.querySelector('#input-import-json').onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          importBackupJson(await file.text());
          updateHeaderStats();
          showToast('Backup restored!');
          close();
          renderActiveView();
        } catch (err) {
          showToast(err.message);
        }
      };

      body.querySelector('#btn-save-settings').onclick = () => {
        updateSettings({
          scriptMode: body.querySelector('#set-script').value,
          voiceName: body.querySelector('#set-voice').value,
          speechRate: Number(body.querySelector('#set-rate').value),
          dailyNewLimit: Number(body.querySelector('#set-daily').value) || 5,
          geminiApiKey: body.querySelector('#set-gemini-key').value.trim(),
          geminiModel: body.querySelector('#set-gemini-model').value
        });
        updateHeaderStats();
        showToast('Settings saved');
        close();
        renderActiveView();
      };
    }
  });
}

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  renderActiveView();
}

function renderActiveView() {
  const ctx = {
    autoDripped: autoDrippedCount,
    showToast,
    updateHeaderStats,
    openGrammarModal,
    switchTab
  };
  if (activeTab === 'speak') renderSpeakView(mainView, ctx);
  else if (activeTab === 'vocab') renderVocabView(mainView, ctx);
  else if (activeTab === 'quiz') renderQuizView(mainView, ctx);
  else if (activeTab === 'dictionary') renderDictionaryView(mainView, ctx);
  else if (activeTab === 'grammar') renderGrammarView(mainView, ctx);
}

// Init app
initDefaultQueue();
autoDrippedCount = autoDripNewWords();
updateHeaderStats();

if (autoDrippedCount > 0) {
  showToast(`Added ${autoDrippedCount} new words to today's practice!`);
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

btnScriptToggle.onclick = () => {
  const order = ['adaptive', 'romaji', 'japanese'];
  const current = getState().settings.scriptMode;
  const next = order[(order.indexOf(current) + 1) % order.length];
  updateSettings({ scriptMode: next });
  updateHeaderStats();
  renderActiveView();
};

document.getElementById('btn-kana-refresher').onclick = () => {
  openModal(buildKanaModalContent());
};
document.getElementById('btn-settings').onclick = openSettingsModal;
document.getElementById('modal-close').onclick = closeModal;
modalBackdrop.onclick = (e) => {
  if (e.target === modalBackdrop) closeModal();
};

renderActiveView();
