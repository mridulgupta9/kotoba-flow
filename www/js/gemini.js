function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function callGemini(apiKey, model, parts) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }]
    })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini API error (${res.status})`);
  }
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export async function testGeminiKey(apiKey, model = 'gemini-2.5-flash') {
  const text = await callGemini(apiKey, model, [{ text: 'Reply with just: OK' }]);
  return text.trim();
}

export async function generateAiQuestion(apiKey, model, dueWords, learnedGrammar) {
  const wordList = dueWords.slice(0, 6).map((w) => `${w.kanji} (${w.kana}: ${w.english})`).join(', ');
  const grammarList = learnedGrammar.slice(0, 8).join(', ') || 'basic です/ます';

  const prompt = `Create ONE natural, beginner-friendly (JLPT N5-N4) spoken Japanese Q&A prompt for a learner.
Weave in 1 or 2 of these vocab words if possible: ${wordList || '元気, 食べる, 好き'}.
Known grammar IDs: ${grammarList}.
Return ONLY valid JSON (no markdown fences) with exact keys:
{
  "topic": "string",
  "questionJa": "string",
  "questionKana": "string",
  "questionRomaji": "string",
  "questionEn": "string",
  "hintJa": "string",
  "hintEn": "string",
  "sampleAnswerJa": "string",
  "sampleAnswerKana": "string",
  "sampleAnswerRomaji": "string",
  "sampleAnswerEn": "string",
  "expectedKeywordsKana": ["string"]
}`;

  const raw = await callGemini(apiKey, model, [{ text: prompt }]);
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    id: `ai-${Date.now()}`,
    vocabIds: dueWords.slice(0, 2).map((w) => w.id),
    grammarIds: [],
    isAi: true,
    ...parsed
  };
}

export async function evaluatePronunciationWithAudio(apiKey, model, audioBlob, questionJa, sampleAnswerJa, transcript) {
  const parts = [
    {
      text: `You are a warm, concise Japanese speaking coach.
Question asked: "${questionJa}"
Example answer: "${sampleAnswerJa}"
Speech-to-text heard: "${transcript || '(none)'}"
Listen to the learner's audio and give brief, encouraging feedback in 3 short bullet points:
1. Pronunciation & rhythm (long vowels, っ pauses, pitch/clarity)
2. Whether their answer makes sense for the question
3. One natural native phrasing tip.`
    }
  ];

  if (audioBlob) {
    const base64 = await blobToBase64(audioBlob);
    parts.push({
      inlineData: {
        mimeType: audioBlob.type || 'audio/webm',
        data: base64
      }
    });
  }

  return callGemini(apiKey, model, parts);
}
