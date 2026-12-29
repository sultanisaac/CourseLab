import type { PlacementQuiz } from "@/lib/schemas/booking";

export const SEED_PLACEMENT_QUIZZES: PlacementQuiz[] = [
  {
    languageSlug: "mandarin",
    title: { id: "Tes Penempatan Bahasa Mandarin (HSK)", en: "Mandarin Placement Test (HSK)" },
    questions: [
      {
        id: "zh-1",
        prompt: { id: "Apa arti dari '你好 (Nǐ hǎo)'?", en: "What does '你好 (Nǐ hǎo)' mean?" },
        options: [
          "Terima kasih / Thank you",
          "Halo / Hello",
          "Sampai jumpa / Goodbye",
          "Maaf / Sorry",
        ],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "zh-2",
        prompt: {
          id: "Pilih kata bilangan yang benar untuk 'tiga buku': 三___书",
          en: "Choose the correct measure word for 'three books': 三___书",
        },
        options: ["个 (gè)", "本 (běn)", "只 (zhī)", "杯 (bēi)"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "zh-3",
        prompt: {
          id: "Lengkapi kalimat: 我每天早上七点___起床。",
          en: "Complete: 我每天早上七点___起床。",
        },
        options: ["半 (bàn)", "很 (hěn)", "吗 (ma)", "的 (de)"],
        correctIndex: 0,
        weight: 1,
      },
      {
        id: "zh-4",
        prompt: {
          id: "Partikel untuk menyatakan pengalaman masa lalu ('pernah'): 我去___北京。",
          en: "Particle indicating past experience ('have been'): 我去___北京。",
        },
        options: ["着 (zhe)", "了 (le)", "过 (guo)", "得 (de)"],
        correctIndex: 2,
        weight: 2,
      },
      {
        id: "zh-5",
        prompt: {
          id: "Pilih konjungsi pasangan yang tepat: 虽然下雨了，___他还是去跑步。",
          en: "Choose the matching conjunction: 虽然下雨了，___他还是去跑步。",
        },
        options: ["因为 (yīnwèi)", "但是 (dànshì)", "所以 (suǒyǐ)", "如果 (rúguǒ)"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "zh-6",
        prompt: {
          id: "Apa makna idiom '马马虎虎 (mǎmǎhūhū)'?",
          en: "What does '马马虎虎 (mǎmǎhūhū)' mean?",
        },
        options: [
          "Sangat cepat / Very fast",
          "Biasa saja / So-so",
          "Sangat rapi / Very neat",
          "Luar biasa / Extraordinary",
        ],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "zh-7",
        prompt: {
          id: "Pilih struktur 把 yang benar:",
          en: "Choose the grammatically correct 把 sentence:",
        },
        options: ["我把作业写完了。", "我写把作业完了。", "把作业我完写了。", "我把写作业完了。"],
        correctIndex: 0,
        weight: 2,
      },
      {
        id: "zh-8",
        prompt: {
          id: "Sinonim paling dekat untuk '坚持 (jiānchí)' dalam konteks belajar:",
          en: "Closest meaning of '坚持 (jiānchí)' in a study context:",
        },
        options: [
          "Menyerah / Give up",
          "Bertahan & konsisten / Persist",
          "Menunda / Postpone",
          "Mengeluh / Complain",
        ],
        correctIndex: 1,
        weight: 3,
      },
      {
        id: "zh-9",
        prompt: {
          id: "Lengkapi kalimat formal: 无论遇到什么困难，我们都___放弃。",
          en: "Complete the formal sentence: 无论遇到什么困难，我们都___放弃。",
        },
        options: ["绝不 (juébù)", "非常 (fēicháng)", "也许 (yěxǔ)", "刚刚 (gānggāng)"],
        correctIndex: 0,
        weight: 3,
      },
      {
        id: "zh-10",
        prompt: { id: "Makna kata '效率 (xiàolǜ)' adalah:", en: "The word '效率 (xiàolǜ)' means:" },
        options: [
          "Biaya / Cost",
          "Efisiensi / Efficiency",
          "Pengalaman / Experience",
          "Tanggung jawab / Responsibility",
        ],
        correctIndex: 1,
        weight: 3,
      },
    ],
    levelBands: [
      {
        minScore: 0,
        maxScore: 4,
        level: "HSK 1",
        summary: {
          id: "Cocok memulai dari fondasi Pinyin, 4 nada, dan 150 kosakata inti HSK 1.",
          en: "Best starting at HSK 1 foundations: Pinyin, the 4 tones, and 150 core words.",
        },
      },
      {
        minScore: 5,
        maxScore: 9,
        level: "HSK 2",
        summary: {
          id: "Anda sudah mengenal dasar Mandarin. Lanjutkan ke percakapan harian HSK 2.",
          en: "You know the basics! Progress to everyday conversations at HSK 2.",
        },
      },
      {
        minScore: 10,
        maxScore: 14,
        level: "HSK 3",
        summary: {
          id: "Kemampuan dasar Anda kuat. Siap masuk level menengah awal HSK 3.",
          en: "Solid fundamentals, ready for lower-intermediate HSK 3.",
        },
      },
      {
        minScore: 15,
        maxScore: 20,
        level: "HSK 4",
        summary: {
          id: "Sangat baik! Anda siap mengasah diskusi formal & persiapan ujian HSK 4–5.",
          en: "Excellent! Ready for fluent discussion and HSK 4–5 exam preparation.",
        },
      },
    ],
  },
  {
    languageSlug: "japanese",
    title: { id: "Tes Penempatan Bahasa Jepang (JLPT)", en: "Japanese Placement Test (JLPT)" },
    questions: [
      {
        id: "ja-1",
        prompt: {
          id: "Bagaimana membaca hiragana 'ありがとう'?",
          en: "How is the hiragana 'ありがとう' read?",
        },
        options: ["Ohayou", "Arigatou", "Konbanwa", "Sayounara"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "ja-2",
        prompt: {
          id: "Pilih partikel yang tepat: わたし___がくせいです。",
          en: "Choose the correct particle: わたし___がくせいです。",
        },
        options: ["を (wo)", "に (ni)", "は (wa)", "で (de)"],
        correctIndex: 2,
        weight: 1,
      },
      {
        id: "ja-3",
        prompt: {
          id: "Bentuk lampau sopan dari 食べます (tabemasu) adalah:",
          en: "Polite past tense of 食べます (tabemasu):",
        },
        options: ["食べません", "食べました", "食べて", "食べたい"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "ja-4",
        prompt: {
          id: "Arti dari bentuk ～てもいいですか (te mo ii desu ka):",
          en: "Meaning of ～てもいいですか (te mo ii desu ka):",
        },
        options: [
          "Harus melakukan / Must do",
          "Bolehkah saya...? / May I...?",
          "Tidak boleh / Must not",
          "Sedang melakukan / Doing",
        ],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "ja-5",
        prompt: {
          id: "Pilih bentuk potensial dari 話す (hanasu: berbicara):",
          en: "Potential form of 話す (hanasu: to speak):",
        },
        options: [
          "話せる (hanaseru)",
          "話した (hanashita)",
          "話そう (hanasou)",
          "話させる (hanasaseru)",
        ],
        correctIndex: 0,
        weight: 2,
      },
      {
        id: "ja-6",
        prompt: {
          id: "Lengkapi: 日本へ行く___、ビザを取らなければなりません。",
          en: "Complete: 日本へ行く___、ビザを取らなければなりません。",
        },
        options: ["ために (tame ni)", "ながら (nagara)", "ばかり (bakari)", "しか (shika)"],
        correctIndex: 0,
        weight: 2,
      },
      {
        id: "ja-7",
        prompt: {
          id: "Arti pola ～ようにする (you ni suru):",
          en: "Meaning of ～ようにする (you ni suru):",
        },
        options: [
          "Kebetulan terjadi",
          "Berusaha membiasakan diri / Make an effort to",
          "Sepertinya hujan",
          "Sudah selesai",
        ],
        correctIndex: 1,
        weight: 3,
      },
      {
        id: "ja-8",
        prompt: {
          id: "Bentuk hormat (Sonkeigo) untuk 行く (pergi) / 来る (datang):",
          en: "Respectful (Sonkeigo) verb for 行く / 来る:",
        },
        options: ["参る (mairu)", "いらっしゃる (irassharu)", "いただく (itadaku)", "申す (mousu)"],
        correctIndex: 1,
        weight: 3,
      },
    ],
    levelBands: [
      {
        minScore: 0,
        maxScore: 4,
        level: "JLPT N5",
        summary: {
          id: "Mulai dari Hiragana, Katakana, tata bahasa dasar, dan percakapan JLPT N5.",
          en: "Start with Hiragana, Katakana, basic grammar, and JLPT N5 essentials.",
        },
      },
      {
        minScore: 5,
        maxScore: 9,
        level: "JLPT N4",
        summary: {
          id: "Dasar Anda baik! Lanjutkan ke bentuk-te, potensial, dan Kanji JLPT N4.",
          en: "Great basics! Advance to te-forms, potential verbs, and JLPT N4 Kanji.",
        },
      },
      {
        minScore: 10,
        maxScore: 15,
        level: "JLPT N3",
        summary: {
          id: "Siap masuk level menengah JLPT N3 dengan fokus bacaan panjang & Keigo.",
          en: "Ready for intermediate JLPT N3 focusing on reading fluency & Keigo.",
        },
      },
    ],
  },
  {
    languageSlug: "english",
    title: { id: "Tes Penempatan Bahasa Inggris (CEFR)", en: "English Placement Test (CEFR)" },
    questions: [
      {
        id: "en-1",
        prompt: {
          id: "She ___ to school by bus every morning.",
          en: "She ___ to school by bus every morning.",
        },
        options: ["go", "goes", "going", "gone"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "en-2",
        prompt: { id: "We ___ in Jakarta since 2021.", en: "We ___ in Jakarta since 2021." },
        options: ["live", "lived", "have lived", "are living"],
        correctIndex: 2,
        weight: 1,
      },
      {
        id: "en-3",
        prompt: {
          id: "If I ___ more time, I would learn a third language.",
          en: "If I ___ more time, I would learn a third language.",
        },
        options: ["have", "had", "will have", "am having"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "en-4",
        prompt: {
          id: "Despite ___ tired, she finished the essay before midnight.",
          en: "Despite ___ tired, she finished the essay before midnight.",
        },
        options: ["she was", "being", "to be", "been"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "en-5",
        prompt: {
          id: "By the time we arrived, the workshop ___.",
          en: "By the time we arrived, the workshop ___.",
        },
        options: [
          "already starts",
          "has already started",
          "had already started",
          "was already start",
        ],
        correctIndex: 2,
        weight: 2,
      },
      {
        id: "en-6",
        prompt: {
          id: "Not only ___ the presentation clear, but it was also persuasive.",
          en: "Not only ___ the presentation clear, but it was also persuasive.",
        },
        options: ["was", "it was", "is it", "did"],
        correctIndex: 0,
        weight: 3,
      },
      {
        id: "en-7",
        prompt: {
          id: "Choose the best academic synonym for 'reduce significantly':",
          en: "Choose the best academic synonym for 'reduce significantly':",
        },
        options: ["mitigate substantially", "make small", "drop down", "cut off"],
        correctIndex: 0,
        weight: 3,
      },
    ],
    levelBands: [
      {
        minScore: 0,
        maxScore: 4,
        level: "CEFR A1",
        summary: {
          id: "Bangun kepercayaan diri kosakata dasar dan percakapan sehari-hari di level A1–A2.",
          en: "Build everyday vocabulary and speaking confidence at CEFR A1–A2.",
        },
      },
      {
        minScore: 5,
        maxScore: 9,
        level: "CEFR B1",
        summary: {
          id: "Anda siap masuk level Intermediate (B1–B2) untuk diskusi lancar & tata bahasa kompleks.",
          en: "Ready for Intermediate (B1–B2) for fluent conversation & complex grammar.",
        },
      },
      {
        minScore: 10,
        maxScore: 14,
        level: "CEFR C1",
        summary: {
          id: "Sangat kuat! Ideal untuk persiapan IELTS Band 7.0+, TOEFL iBT, atau Business English.",
          en: "Strong command! Ideal for IELTS Band 7.0+, TOEFL iBT, or Business English.",
        },
      },
    ],
  },
  {
    languageSlug: "german",
    title: { id: "Tes Penempatan Bahasa Jerman (CEFR)", en: "German Placement Test (CEFR)" },
    questions: [
      {
        id: "de-1",
        prompt: { id: "Wie ___ du? Ich heiße Clara.", en: "Wie ___ du? Ich heiße Clara." },
        options: ["heiße", "heißt", "heißen", "heißst"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "de-2",
        prompt: {
          id: "Pilih artikel yang tepat untuk 'Buch' (buku): ___ Buch.",
          en: "Choose the correct article for 'Buch' (book): ___ Buch.",
        },
        options: ["der", "die", "das", "den"],
        correctIndex: 2,
        weight: 1,
      },
      {
        id: "de-3",
        prompt: {
          id: "Ich fahre morgen mit ___ Zug nach Berlin.",
          en: "Ich fahre morgen mit ___ Zug nach Berlin.",
        },
        options: ["der", "den", "dem", "das"],
        correctIndex: 2,
        weight: 2,
      },
      {
        id: "de-4",
        prompt: {
          id: "Lengkapi urutan kata dengan 'weil': Ich lerne Deutsch, weil ich in Deutschland ___.",
          en: "Complete word order with 'weil': Ich lerne Deutsch, weil ich in Deutschland ___.",
        },
        options: ["will studieren", "studieren will", "studiere will", "will zu studieren"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "de-5",
        prompt: {
          id: "Konjunktiv II sopan: ___ Sie mir bitte helfen?",
          en: "Polite Konjunktiv II: ___ Sie mir bitte helfen?",
        },
        options: ["Können", "Könnten", "Konnten", "Kannst"],
        correctIndex: 1,
        weight: 3,
      },
    ],
    levelBands: [
      {
        minScore: 0,
        maxScore: 3,
        level: "CEFR A1",
        summary: {
          id: "Mulai dari CEFR A1 untuk menguasai artikel der/die/das dan percakapan dasar.",
          en: "Start at CEFR A1 to master der/die/das articles and core conversation.",
        },
      },
      {
        minScore: 4,
        maxScore: 6,
        level: "CEFR A2",
        summary: {
          id: "Lanjutkan ke CEFR A2–B1 dengan fokus kasus Dativ/Akkusativ & kalimat majemuk.",
          en: "Continue to CEFR A2–B1 focusing on Dative/Accusative & subordinate clauses.",
        },
      },
      {
        minScore: 7,
        maxScore: 9,
        level: "CEFR B2",
        summary: {
          id: "Bagus sekali! Siap menuju Goethe B2, Studienkolleg, atau Ausbildung.",
          en: "Great job! Ready for Goethe B2, Studienkolleg, or Ausbildung prep.",
        },
      },
    ],
  },
  {
    languageSlug: "korean",
    title: { id: "Tes Penempatan Bahasa Korea (TOPIK)", en: "Korean Placement Test (TOPIK)" },
    questions: [
      {
        id: "ko-1",
        prompt: { id: "Apa arti dari '안녕하세요'?", en: "What does '안녕하세요' mean?" },
        options: ["Terima kasih", "Halo / Apa kabar", "Permisi", "Selamat tinggal"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "ko-2",
        prompt: {
          id: "Pilih partikel objek untuk '커피' (kopi): 커피___ 마셔요.",
          en: "Object particle for '커피' (coffee): 커피___ 마셔요.",
        },
        options: ["을", "를", "이", "가"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "ko-3",
        prompt: {
          id: "Bentuk lampau dari 가다 (pergi):",
          en: "Past tense polite form of 가다 (to go):",
        },
        options: ["가요", "갔어요", "갈 거예요", "가고 있어요"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "ko-4",
        prompt: {
          id: "Arti pola -(으)면 (e.g. 시간이 있으면):",
          en: "Meaning of -(으)면 (e.g. 시간이 있으면):",
        },
        options: ["Karena / Because", "Jika / If", "Walaupun / Although", "Sambil / While"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "ko-5",
        prompt: {
          id: "Pilih penghubung kontras yang tepat: 한국어는 재미있___ 조금 어려워요.",
          en: "Choose the contrast connector: 한국어는 재미있___ 조금 어려워요.",
        },
        options: ["고", "지만", "아서", "면"],
        correctIndex: 1,
        weight: 3,
      },
    ],
    levelBands: [
      {
        minScore: 0,
        maxScore: 3,
        level: "TOPIK I (Level 1)",
        summary: {
          id: "Mulai dari Hangeul, partikel dasar, dan percakapan TOPIK I Level 1.",
          en: "Start with Hangeul, core particles, and TOPIK I Level 1 conversation.",
        },
      },
      {
        minScore: 4,
        maxScore: 6,
        level: "TOPIK I (Level 2)",
        summary: {
          id: "Sudah lancar Hangeul! Lanjutkan ke TOPIK I Level 2.",
          en: "Comfortable with Hangeul! Progress to TOPIK I Level 2.",
        },
      },
      {
        minScore: 7,
        maxScore: 9,
        level: "TOPIK II (Level 3–4)",
        summary: {
          id: "Hebat! Anda siap masuk jalur menengah TOPIK II.",
          en: "Awesome! You are ready for intermediate TOPIK II training.",
        },
      },
    ],
  },
  {
    languageSlug: "indonesian",
    title: { id: "Tes Penempatan BIPA", en: "Indonesian (BIPA) Placement Test" },
    questions: [
      {
        id: "id-1",
        prompt: {
          id: "What is the polite way to say 'Thank you'?",
          en: "What is the polite way to say 'Thank you'?",
        },
        options: ["Selamat pagi", "Terima kasih", "Sama-sama", "Permisi"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "id-2",
        prompt: {
          id: "Choose the correct negation for nouns: 'Dia ___ guru.'",
          en: "Choose the correct negation for nouns: 'Dia ___ guru.'",
        },
        options: ["tidak", "bukan", "belum", "jangan"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "id-3",
        prompt: {
          id: "Prefix 'me-' + 'tulis' (to write) becomes:",
          en: "Prefix 'me-' + 'tulis' (to write) becomes:",
        },
        options: ["metulis", "mentulis", "menulis", "mengtulis"],
        correctIndex: 2,
        weight: 2,
      },
      {
        id: "id-4",
        prompt: {
          id: "Passive form of 'Saya membaca buku itu':",
          en: "Passive form of 'Saya membaca buku itu':",
        },
        options: [
          "Buku itu dibaca oleh saya",
          "Buku itu membaca saya",
          "Saya dibaca buku itu",
          "Buku itu terbaca saya",
        ],
        correctIndex: 0,
        weight: 2,
      },
      {
        id: "id-5",
        prompt: {
          id: "Formal register equivalent of 'nggak bisa dateng':",
          en: "Formal register equivalent of 'nggak bisa dateng':",
        },
        options: ["tidak dapat hadir", "tidak mau pergi", "belum sampai", "kurang sempat"],
        correctIndex: 0,
        weight: 3,
      },
    ],
    levelBands: [
      {
        minScore: 0,
        maxScore: 3,
        level: "BIPA 1",
        summary: {
          id: "Cocok memulai di BIPA 1 untuk percakapan praktis harian di Jakarta.",
          en: "Start at BIPA 1 for practical daily communication in Jakarta.",
        },
      },
      {
        minScore: 4,
        maxScore: 6,
        level: "BIPA 3",
        summary: {
          id: "Siap masuk BIPA 3 untuk imbuhan aktif/pasif dan komunikasi kantor.",
          en: "Ready for BIPA 3 covering affixes and workplace fluency.",
        },
      },
      {
        minScore: 7,
        maxScore: 9,
        level: "BIPA 5",
        summary: {
          id: "Sangat baik! Lanjutkan ke BIPA 5–6 untuk bahasa formal & UKBI.",
          en: "Excellent! Advance to BIPA 5–6 for formal Indonesian & UKBI.",
        },
      },
    ],
  },
  {
    languageSlug: "spanish",
    title: { id: "Tes Penempatan Bahasa Spanyol (DELE)", en: "Spanish Placement Test (DELE)" },
    questions: [
      {
        id: "es-1",
        prompt: { id: "Apa arti 'Buenos días'?", en: "What does 'Buenos días' mean?" },
        options: ["Selamat malam", "Selamat pagi", "Terima kasih", "Sampai besok"],
        correctIndex: 1,
        weight: 1,
      },
      {
        id: "es-2",
        prompt: {
          id: "Pilih kata kerja yang tepat (profesi): Yo ___ estudiante.",
          en: "Choose the right verb (profession): Yo ___ estudiante.",
        },
        options: ["soy", "estoy", "tengo", "voy"],
        correctIndex: 0,
        weight: 1,
      },
      {
        id: "es-3",
        prompt: {
          id: "Ayer nosotros ___ paella en Madrid.",
          en: "Ayer nosotros ___ paella en Madrid.",
        },
        options: ["comemos", "comimos", "comeremos", "comíamos"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "es-4",
        prompt: {
          id: "Pilih 'por' atau 'para': Este regalo es ___ ti.",
          en: "Choose 'por' or 'para': Este regalo es ___ ti.",
        },
        options: ["por", "para", "de", "con"],
        correctIndex: 1,
        weight: 2,
      },
      {
        id: "es-5",
        prompt: {
          id: "Subjuntivo: Espero que tú ___ un buen viaje.",
          en: "Subjunctive: Espero que tú ___ un buen viaje.",
        },
        options: ["tienes", "tengas", "tendrás", "tuviste"],
        correctIndex: 1,
        weight: 3,
      },
    ],
    levelBands: [
      {
        minScore: 0,
        maxScore: 3,
        level: "CEFR A1",
        summary: {
          id: "Mulai di CEFR A1 untuk fondasi ser/estar dan percakapan dasar Spanyol.",
          en: "Start at CEFR A1 for ser/estar foundations and basic conversation.",
        },
      },
      {
        minScore: 4,
        maxScore: 6,
        level: "CEFR A2",
        summary: {
          id: "Lanjutkan ke CEFR A2–B1 untuk tenses lampau dan persiapan DELE.",
          en: "Progress to CEFR A2–B1 for past tenses and DELE preparation.",
        },
      },
      {
        minScore: 7,
        maxScore: 9,
        level: "CEFR B2",
        summary: {
          id: "Luar biasa! Anda siap mengasah Subjuntivo dan ujian DELE B2/SIELE.",
          en: "Great work! Ready for Subjunctive mastery and DELE B2/SIELE.",
        },
      },
    ],
  },
];
