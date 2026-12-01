import { katakanaToHiragana } from './data/kana.js';
import { CURATED_VOCAB } from './data/vocab.js';
import { getState } from './storage.js';

const EXTRA_KANJI_KANA = [
  ['お寿司', 'おすし'], ['お水', 'おみず'], ['日本料理', 'にほんりょうり'],
  ['私', 'わたし'], ['僕', 'ぼく'], ['食べ', 'たべ'], ['飲み', 'のみ'],
  ['行き', 'いき'], ['見', 'み'], ['聞き', 'きき'], ['話し', 'はなし'],
  ['読み', 'よみ'], ['買い', 'かい'], ['寝', 'ね'], ['起き', 'おき'],
  ['休み', 'やすみ'], ['降って', 'ふって'], ['歩いて', 'あるいて'],
  ['少し', 'すこし'], ['大好き', 'だいすき'], ['何時', 'なんじ'], ['何', 'なに'],
  ['一', 'いち'], ['二', 'に'], ['三', 'さん'], ['四', 'よん'], ['五', 'ご'],
  ['六', 'ろく'], ['七', 'しち'], ['八', 'はち'], ['九', 'く'], ['十', 'じゅう'],
  ['時', 'じ']
];

const KANJI_TO_KANA_PAIRS = [
  ...CURATED_VOCAB.filter((w) => w.kanji && w.kana && w.kanji !== w.kana).map((w) => [w.kanji, w.kana]),
  ...EXTRA_KANJI_KANA
].sort((a, b) => b[0].length - a[0].length);

let cachedVoices = [];
let activeAudio = null;
let activeAudioUrl = null;
const IS_LOCAL_SERVER = location.hostname === 'localhost' || location.hostname === '127.0.0.1';

function refreshVoices() {
  if (!('speechSynthesis' in window)) return [];
  cachedVoices = window.speechSynthesis.getVoices() || [];
  return cachedVoices;
}

if ('speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

export function getJapaneseVoices() {
  const list = cachedVoices.length ? cachedVoices : refreshVoices();
  return list.filter((v) => v.lang && v.lang.toLowerCase().startsWith('ja'));
}

export function speakJapanese(text, rateOverride = null) {
  return new Promise(async (resolve) => {
    if (!text) {
      resolve(false);
      return;
    }

    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    if (activeAudioUrl) {
      URL.revokeObjectURL(activeAudioUrl);
      activeAudioUrl = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const { settings } = getState();
    const rate = rateOverride ?? Number(settings.speechRate || 0.9);

    const fallbackToSpeechSynthesis = () => {
      if (!('speechSynthesis' in window)) {
        resolve(false);
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      utter.rate = rate;
      const jpVoices = getJapaneseVoices();
      const preferred =
        jpVoices.find((v) => v.name === settings.voiceName) ||
        jpVoices.find((v) => /Google|Nanami|Haruka|Kyoko|O-Ren/i.test(v.name)) ||
        jpVoices[0];
      if (preferred) utter.voice = preferred;
      utter.onend = () => resolve(true);
      utter.onerror = () => resolve(false);
      window.speechSynthesis.speak(utter);
    };

    if (!IS_LOCAL_SERVER) {
      fallbackToSpeechSynthesis();
      return;
    }

    try {
      const res = await fetch(`/api/tts?text=${encodeURIComponent(text)}`);
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      activeAudio = audio;
      activeAudioUrl = url;
      audio.playbackRate = Math.min(1.5, Math.max(0.5, rate));

      const cleanup = () => {
        if (activeAudio === audio) activeAudio = null;
        if (activeAudioUrl === url) {
          URL.revokeObjectURL(url);
          activeAudioUrl = null;
        }
      };

      audio.onended = () => {
        cleanup();
        resolve(true);
      };
      audio.onerror = () => {
        cleanup();
        fallbackToSpeechSynthesis();
      };
      await audio.play();
    } catch {
      fallbackToSpeechSynthesis();
    }
  });
}

export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * Starts Japanese speech recognition + optional MediaRecorder capture.
 * Returns a controller with { stop(), promise }.
 */
export function startListening({ onInterim = () => {} } = {}) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let mediaRecorder = null;
  let mediaStream = null;
  let chunks = [];
  let finalTranscript = '';
  let stopped = false;

  const promise = new Promise(async (resolve, reject) => {
    if (!Recognition) {
      reject(new Error('SpeechRecognition is not supported in this browser. Use Chrome or Edge, or type your answer below.'));
      return;
    }

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(mediaStream);
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        mediaRecorder.start();
      }
    } catch {
      // Proceed with SpeechRecognition even if MediaRecorder fails
    }

    recognition = new Recognition();
    recognition.lang = 'ja-JP';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript;
        } else {
          interim += res[0].transcript;
        }
      }
      onInterim((finalTranscript + interim).trim());
    };

    recognition.onerror = (event) => {
      cleanupStream();
      if (!stopped && event.error !== 'no-speech') {
        reject(new Error(`Mic error: ${event.error}`));
      } else {
        finish();
      }
    };

    recognition.onend = () => {
      finish();
    };

    function cleanupStream() {
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
        mediaStream = null;
      }
    }

    function finish() {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.onstop = () => {
          cleanupStream();
          const blob = chunks.length ? new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' }) : null;
          resolve({ transcript: finalTranscript.trim(), audioBlob: blob });
        };
        mediaRecorder.stop();
      } else {
        cleanupStream();
        resolve({ transcript: finalTranscript.trim(), audioBlob: null });
      }
    }

    recognition.start();
  });

  return {
    stop() {
      stopped = true;
      try {
        recognition?.stop();
      } catch {
        // ignore
      }
    },
    promise
  };
}

export function toHiragana(str = '') {
  let out = str;
  for (const [kanji, kana] of KANJI_TO_KANA_PAIRS) {
    if (out.includes(kanji)) {
      out = out.split(kanji).join(kana);
    }
  }
  return katakanaToHiragana(out);
}

function normalizeKana(str = '') {
  return toHiragana(str)
    .replace(/[\s、。！？.,!?「」『』()（）]/g, '')
    .trim();
}

export function comparePronunciation(spokenRaw, targetKanaRaw, expectedKeywords = []) {
  const spoken = normalizeKana(spokenRaw);
  const target = normalizeKana(targetKanaRaw);

  if (!spoken) {
    return {
      score: 0,
      matchedKeywords: [],
      diffTokens: [{ char: target || '—', ok: false }],
      feedbackTips: ['No Japanese speech detected. Try speaking clearly closer to the mic, or type your answer.']
    };
  }

  // LCS matrix for character-level alignment
  const m = target.length;
  const n = spoken.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = target[i - 1] === spoken[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  const matchedTargetIndices = new Set();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (target[i - 1] === spoken[j - 1]) {
      matchedTargetIndices.add(i - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const diffTokens = [...target].map((ch, idx) => ({
    char: ch,
    ok: matchedTargetIndices.has(idx)
  }));

  const matchedKeywords = expectedKeywords.filter((kw) => spoken.includes(normalizeKana(kw)));
  const lcsScore = m > 0 ? Math.round((matchedTargetIndices.size / m) * 100) : 0;
  const kwBonus = expectedKeywords.length > 0 && matchedKeywords.length > 0
    ? Math.round((matchedKeywords.length / expectedKeywords.length) * 35)
    : 0;
  const score = Math.min(100, Math.max(lcsScore, Math.min(95, lcsScore + kwBonus)));

  const tips = [];
  if (expectedKeywords.length && matchedKeywords.length === 0) {
    tips.push(`Try including one of the key words/endings: ${expectedKeywords.join(' / ')}`);
  }
  if ((target.includes('う') || target.includes('ー')) && !spoken.includes('う') && lcsScore < 85) {
    tips.push('Watch long vowels (e.g. おはよう, コーヒー) — hold the vowel for two beats.');
  }
  if (target.includes('っ') && !spoken.includes('っ')) {
    tips.push('Remember the small pause for っ (double consonant) before the next sound.');
  }
  if (score >= 80 && tips.length === 0) {
    tips.push('Great clarity and natural phrasing!');
  }

  return { score, matchedKeywords, diffTokens, feedbackTips: tips };
}
