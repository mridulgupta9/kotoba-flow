export const HIRAGANA = [
  { char: 'あ', romaji: 'a', type: 'basic' }, { char: 'い', romaji: 'i', type: 'basic' }, { char: 'う', romaji: 'u', type: 'basic' }, { char: 'え', romaji: 'e', type: 'basic' }, { char: 'お', romaji: 'o', type: 'basic' },
  { char: 'か', romaji: 'ka', type: 'basic' }, { char: 'き', romaji: 'ki', type: 'basic' }, { char: 'く', romaji: 'ku', type: 'basic' }, { char: 'け', romaji: 'ke', type: 'basic' }, { char: 'こ', romaji: 'ko', type: 'basic' },
  { char: 'さ', romaji: 'sa', type: 'basic' }, { char: 'し', romaji: 'shi', type: 'basic' }, { char: 'す', romaji: 'su', type: 'basic' }, { char: 'せ', romaji: 'se', type: 'basic' }, { char: 'そ', romaji: 'so', type: 'basic' },
  { char: 'た', romaji: 'ta', type: 'basic' }, { char: 'ち', romaji: 'chi', type: 'basic' }, { char: 'つ', romaji: 'tsu', type: 'basic' }, { char: 'て', romaji: 'te', type: 'basic' }, { char: 'と', romaji: 'to', type: 'basic' },
  { char: 'な', romaji: 'na', type: 'basic' }, { char: 'に', romaji: 'ni', type: 'basic' }, { char: 'ぬ', romaji: 'nu', type: 'basic' }, { char: 'ね', romaji: 'ne', type: 'basic' }, { char: 'の', romaji: 'no', type: 'basic' },
  { char: 'は', romaji: 'ha', type: 'basic' }, { char: 'ひ', romaji: 'hi', type: 'basic' }, { char: 'ふ', romaji: 'fu', type: 'basic' }, { char: 'へ', romaji: 'he', type: 'basic' }, { char: 'ほ', romaji: 'ho', type: 'basic' },
  { char: 'ま', romaji: 'ma', type: 'basic' }, { char: 'み', romaji: 'mi', type: 'basic' }, { char: 'む', romaji: 'mu', type: 'basic' }, { char: 'め', romaji: 'me', type: 'basic' }, { char: 'も', romaji: 'mo', type: 'basic' },
  { char: 'や', romaji: 'ya', type: 'basic' }, { char: '', romaji: '', type: 'empty' }, { char: 'ゆ', romaji: 'yu', type: 'basic' }, { char: '', romaji: '', type: 'empty' }, { char: 'よ', romaji: 'yo', type: 'basic' },
  { char: 'ら', romaji: 'ra', type: 'basic' }, { char: 'り', romaji: 'ri', type: 'basic' }, { char: 'る', romaji: 'ru', type: 'basic' }, { char: 'れ', romaji: 're', type: 'basic' }, { char: 'ろ', romaji: 'ro', type: 'basic' },
  { char: 'わ', romaji: 'wa', type: 'basic' }, { char: '', romaji: '', type: 'empty' }, { char: 'を', romaji: 'wo', type: 'basic' }, { char: '', romaji: '', type: 'empty' }, { char: 'ん', romaji: 'n', type: 'basic' },
  { char: 'が', romaji: 'ga', type: 'dakuten' }, { char: 'ぎ', romaji: 'gi', type: 'dakuten' }, { char: 'ぐ', romaji: 'gu', type: 'dakuten' }, { char: 'げ', romaji: 'ge', type: 'dakuten' }, { char: 'ご', romaji: 'go', type: 'dakuten' },
  { char: 'ざ', romaji: 'za', type: 'dakuten' }, { char: 'じ', romaji: 'ji', type: 'dakuten' }, { char: 'ず', romaji: 'zu', type: 'dakuten' }, { char: 'ぜ', romaji: 'ze', type: 'dakuten' }, { char: 'ぞ', romaji: 'zo', type: 'dakuten' },
  { char: 'だ', romaji: 'da', type: 'dakuten' }, { char: 'ぢ', romaji: 'ji', type: 'dakuten' }, { char: 'づ', romaji: 'zu', type: 'dakuten' }, { char: 'で', romaji: 'de', type: 'dakuten' }, { char: 'ど', romaji: 'do', type: 'dakuten' },
  { char: 'ば', romaji: 'ba', type: 'dakuten' }, { char: 'び', romaji: 'bi', type: 'dakuten' }, { char: 'ぶ', romaji: 'bu', type: 'dakuten' }, { char: 'べ', romaji: 'be', type: 'dakuten' }, { char: 'ぼ', romaji: 'bo', type: 'dakuten' },
  { char: 'ぱ', romaji: 'pa', type: 'dakuten' }, { char: 'ぴ', romaji: 'pi', type: 'dakuten' }, { char: 'ぷ', romaji: 'pu', type: 'dakuten' }, { char: 'ぺ', romaji: 'pe', type: 'dakuten' }, { char: 'ぽ', romaji: 'po', type: 'dakuten' }
];

export const KATAKANA = HIRAGANA.map((item) => {
  if (!item.char) return item;
  const code = item.char.charCodeAt(0) + 0x60;
  return { ...item, char: String.fromCharCode(code) };
});

const DIGRAPHS = {
  'きゃ': 'kya', 'きゅ': 'kyu', 'きょ': 'kyo',
  'しゃ': 'sha', 'しゅ': 'shu', 'しょ': 'sho',
  'ちゃ': 'cha', 'ちゅ': 'chu', 'ちょ': 'cho',
  'にゃ': 'nya', 'にゅ': 'nyu', 'にょ': 'nyo',
  'ひゃ': 'hya', 'ひゅ': 'hyu', 'ひょ': 'hyo',
  'みゃ': 'mya', 'みゅ': 'myu', 'みょ': 'myo',
  'りゃ': 'rya', 'りゅ': 'ryu', 'りょ': 'ryo',
  'ぎゃ': 'gya', 'ぎゅ': 'gyu', 'ぎょ': 'gyo',
  'じゃ': 'ja', 'じゅ': 'ju', 'じょ': 'jo',
  'びゃ': 'bya', 'びゅ': 'byu', 'びょ': 'byo',
  'ぴゃ': 'pya', 'ぴゅ': 'pyu', 'ぴょ': 'pyo',
  'ふぁ': 'fa', 'ふぃ': 'fi', 'ふぇ': 'fe', 'ふぉ': 'fo',
  'てぃ': 'ti', 'でぃ': 'di', 'うぃ': 'wi', 'うぇ': 'we', 'うぉ': 'wo'
};

const MONOGRAPHS = Object.fromEntries(
  HIRAGANA.filter((k) => k.char).map((k) => [k.char, k.romaji])
);
Object.assign(MONOGRAPHS, {
  'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o',
  'ゃ': 'ya', 'ゅ': 'yu', 'ょ': 'yo', 'ゎ': 'wa'
});

export function katakanaToHiragana(str = '') {
  return str.replace(/[\u30A1-\u30F6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

export function kanaToRomaji(input = '') {
  const str = katakanaToHiragana(input);
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const next = str[i + 1] || '';

    // Gemination (small tsu)
    if (ch === 'っ' && next) {
      const pair = str.slice(i + 1, i + 3);
      const mapped = DIGRAPHS[pair] || MONOGRAPHS[next] || '';
      if (mapped) {
        out += mapped[0];
        continue;
      }
    }

    // Long vowel mark (katakana choonpu)
    if (ch === 'ー') {
      const lastVowel = out.match(/[aeiou](?!.*[aeiou])/);
      if (lastVowel) out += lastVowel[0];
      continue;
    }

    const pair = ch + next;
    if (DIGRAPHS[pair]) {
      out += DIGRAPHS[pair];
      i++;
      continue;
    }

    if (MONOGRAPHS[ch]) {
      out += MONOGRAPHS[ch];
      continue;
    }

    out += ch;
  }
  return out;
}
