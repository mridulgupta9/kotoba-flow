export const GRAMMAR_LESSONS = [
  {
    id: 'wa-desu',
    pattern: 'A は B です',
    title: 'Topic + です ("A is B")',
    level: 'N5',
    shortMeaning: 'Marks the topic (は, pronounced "wa") and ends politely with です.',
    formula: '[Topic] は [Noun / Adj] です',
    explanation: 'は (written ha, pronounced wa) introduces what you are talking about. です makes the sentence polite.',
    tip: 'You can drop "私は" (watashi wa) when it is obvious you are talking about yourself!',
    examples: [
      { ja: '私は学生です。', kana: 'わたしはがくせいです。', romaji: 'watashi wa gakusei desu.', en: 'I am a student.' },
      { ja: '今日は暑いです。', kana: 'きょうはあついです。', romaji: 'kyou wa atsui desu.', en: 'Today is hot.' }
    ]
  },
  {
    id: 'ka-question',
    pattern: '〜か',
    title: 'Polite Questions with か',
    level: 'N5',
    shortMeaning: 'Add か at the end of a です/ます sentence to turn it into a question.',
    formula: '[Polite sentence] + か',
    explanation: 'Japanese does not invert word order for questions. Just add か at the end with rising intonation.',
    tip: 'Combine with question words like 何 (nani, what), どこ (doko, where), or いつ (itsu, when).',
    examples: [
      { ja: '元気ですか。', kana: 'げんきですか。', romaji: 'genki desu ka.', en: 'How are you?' },
      { ja: '今、何時ですか。', kana: 'いま、なんじですか。', romaji: 'ima, nanji desu ka.', en: 'What time is it now?' }
    ]
  },
  {
    id: 'wo-object',
    pattern: '〜を [Verb]',
    title: 'Direct Object Particle を (o)',
    level: 'N5',
    shortMeaning: 'Marks the thing that receives the action of a verb.',
    formula: '[Object] を [Verb]',
    explanation: 'を is pronounced "o" in modern Japanese. It connects the noun (water, sushi, movie) to the verb (drink, eat, watch).',
    tip: 'Remember: Japanese puts the object BEFORE the verb!',
    examples: [
      { ja: '水を飲みます。', kana: 'みずをのみます。', romaji: 'mizu wo nomimasu.', en: 'I drink water.' },
      { ja: '映画を見ます。', kana: 'えいがをみます。', romaji: 'eiga wo mimasu.', en: 'I watch a movie.' }
    ]
  },
  {
    id: 'ni-de-place',
    pattern: '〜に / 〜で',
    title: 'Destination に vs. Action Place で',
    level: 'N5',
    shortMeaning: 'に marks destination/time; で marks where an action happens.',
    formula: '[Place] に 行く  |  [Place] で [Action]',
    explanation: 'Use に (or へ) when moving toward a place (行く, 来る). Use で when an activity happens at a location (eat at a restaurant, study at home).',
    tip: 'Think: に = arrow/target, で = stage where the action happens.',
    examples: [
      { ja: '駅に行きます。', kana: 'えきにいきます。', romaji: 'eki ni ikimasu.', en: 'I go to the station.' },
      { ja: '家で勉強します。', kana: 'いえでべんきょうします。', romaji: 'ie de benkyou shimasu.', en: 'I study at home.' }
    ]
  },
  {
    id: 'masu-present',
    pattern: '〜ます / 〜ません',
    title: 'Polite Present & Future Verbs',
    level: 'N5',
    shortMeaning: 'Polite verb ending for habits or future actions.',
    formula: '[Verb stem] + ます (do) / ません (don’t)',
    explanation: 'The ます form covers both habitual actions ("I drink coffee every day") and future plans ("I will go tomorrow").',
    tip: 'Drop る on ru-verbs (食べる → 食べます); change the -u ending to -i on u-verbs (飲む → 飲みます).',
    examples: [
      { ja: '毎日コーヒーを飲みます。', kana: 'まいにちこーひーをのみます。', romaji: 'mainichi koohii wo nomimasu.', en: 'I drink coffee every day.' },
      { ja: '明日、仕事しません。', kana: 'あした、しごとしません。', romaji: 'ashita, shigoto shimasen.', en: 'I won’t work tomorrow.' }
    ]
  },
  {
    id: 'mashita-past',
    pattern: '〜ました / 〜ませんでした',
    title: 'Polite Past Tense',
    level: 'N5',
    shortMeaning: 'Talk about what you did or did not do.',
    formula: '[Verb stem] + ました (did) / ませんでした (didn’t)',
    explanation: 'Swap ます for ました to put any polite verb into the past tense.',
    tip: 'For です nouns/na-adjectives, past tense is でした (deshita).',
    examples: [
      { ja: '昨日、ラーメンを食べました。', kana: 'きのう、らーめんをたべました。', romaji: 'kinou, raamen wo tabemashita.', en: 'I ate ramen yesterday.' },
      { ja: 'よく寝ましたか。', kana: 'よくねましたか。', romaji: 'yoku nemashita ka.', en: 'Did you sleep well?' }
    ]
  },
  {
    id: 'tai-want',
    pattern: '〜たいです',
    title: 'Expressing "Want to..." (〜たい)',
    level: 'N5',
    shortMeaning: 'Attach たい to a verb stem to say what you want to do.',
    formula: '[Verb stem] + たいです',
    explanation: 'Take the ます-form of a verb, drop ます, and add たいです (e.g., 食べます → 食べたいです).',
    tip: 'You can use either を or が before a たい verb: 水を飲みたいです / 水が飲みたいです.',
    examples: [
      { ja: '日本へ行きたいです。', kana: 'にほんへいきたいです。', romaji: 'nihon e ikitai desu.', en: 'I want to go to Japan.' },
      { ja: 'お寿司を食べたいです。', kana: 'おすしをたべたいです。', romaji: 'osushi wo tabetai desu.', en: 'I want to eat sushi.' }
    ]
  },
  {
    id: 'te-imasu',
    pattern: '〜ています',
    title: 'Ongoing Action / State (〜ています)',
    level: 'N5',
    shortMeaning: 'Describes something happening right now or a current state.',
    formula: '[Verb て-form] + います',
    explanation: 'Like English "-ing" ("I am studying Japanese"), and also used for ongoing states like living somewhere or being tired.',
    tip: 'In casual speech, people often shorten 〜ています to 〜てる.',
    examples: [
      { ja: '日本語を勉強しています。', kana: 'にほんごをべんきょうしています。', romaji: 'nihongo wo benkyou shite imasu.', en: 'I am studying Japanese.' },
      { ja: '雨が降っています。', kana: 'あめがふっています。', romaji: 'ame ga futte imasu.', en: 'It is raining.' }
    ]
  },
  {
    id: 'masenka-invite',
    pattern: '〜ませんか',
    title: 'Polite Invitations (〜ませんか)',
    level: 'N5',
    shortMeaning: '"Won’t you...?" / "Shall we...?"',
    formula: '[Verb stem] + ませんか',
    explanation: 'A polite, gentle way to invite someone to do something together without pressuring them.',
    tip: 'Reply positively with いいですね！行きましょう (Sounds good! Let’s go).',
    examples: [
      { ja: 'コーヒーを飲みませんか。', kana: 'こーひーをのみませんか。', romaji: 'koohii wo nomimasen ka.', en: 'Would you like to drink coffee together?' },
      { ja: '週末、映画を見ませんか。', kana: 'しゅうまつ、えいがをみませんか。', romaji: 'shuumatsu, eiga wo mimasen ka.', en: 'Shall we watch a movie this weekend?' }
    ]
  },
  {
    id: 'kara-because',
    pattern: '〜から',
    title: 'Giving Reasons with から ("because")',
    level: 'N5',
    shortMeaning: 'Put から after the reason, followed by the result.',
    formula: '[Reason] から、[Result]',
    explanation: 'Unlike English "because", から comes at the END of the reason clause.',
    tip: 'In conversation, you can also end a short answer with 〜からです ("Because...").',
    examples: [
      { ja: '楽しいですから、毎日勉強します。', kana: 'たのしいですから、まいにちべんきょうします。', romaji: 'tanoshii desu kara, mainichi benkyou shimasu.', en: 'Because it is fun, I study every day.' },
      { ja: '美味しいから、好きです。', kana: 'おいしいから、すきです。', romaji: 'oishii kara, suki desu.', en: 'I like it because it is delicious.' }
    ]
  },
  {
    id: 'suki-like',
    pattern: '〜が好きです',
    title: 'Saying What You Like (が好き)',
    level: 'N5',
    shortMeaning: 'Use particle が (not を) with 好き (suki).',
    formula: '[Thing] が 好きです / 大好きです',
    explanation: 'In Japanese, 好き (like) is an adjective, so the liked thing takes が.',
    tip: '大好き (daisuki) means "really like / love".',
    examples: [
      { ja: '音楽が好きです。', kana: 'おんがくがすきです。', romaji: 'ongaku ga suki desu.', en: 'I like music.' },
      { ja: '猫が大好きです。', kana: 'ねこがだいすきです。', romaji: 'neko ga daisuki desu.', en: 'I love cats.' }
    ]
  },
  {
    id: 'arimasu-imasu',
    pattern: '〜があります / います',
    title: 'Existence: Things vs. Living Beings',
    level: 'N5',
    shortMeaning: 'あります for objects/time; います for people and animals.',
    formula: '[Noun] が あります (things) / います (people/animals)',
    explanation: 'Use あります for inanimate things, places, and abstract things like time or plans. Use います for people, pets, and animals.',
    tip: 'Also used for "to have": 時間がありますか (Do you have time?).',
    examples: [
      { ja: '今日は時間があります。', kana: 'きょうはじかんがあります。', romaji: 'kyou wa jikan ga arimasu.', en: 'I have time today.' },
      { ja: 'うちに猫がいます。', kana: 'うちにねこがいます。', romaji: 'uchi ni neko ga imasu.', en: 'There is a cat at my house.' }
    ]
  }
];
