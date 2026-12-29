import type {
  Announcement,
  AttendanceRecord,
  StudentProfile,
  StudentProgress,
} from "@/lib/schemas/portal";

export const DEMO_ACCOUNTS_INFO = [
  {
    role: "parent" as const,
    id: "user-parent-demo",
    name: "Ibu Ratna Wijaya",
    email: "parent@courselab.id",
    phone: "+6281200001001",
    preferredLocale: "id" as const,
  },
  {
    role: "student" as const,
    id: "user-student-demo",
    name: "Kevin Pratama",
    email: "student@courselab.id",
    phone: "+6281200001002",
    preferredLocale: "en" as const,
  },
  {
    role: "tutor" as const,
    id: "user-tutor-demo",
    name: "Laoshi Mei Lin",
    email: "tutor@courselab.id",
    phone: "+6281200001003",
    preferredLocale: "id" as const,
  },
  {
    role: "admin" as const,
    id: "user-admin-1",
    name: "CourseLab Admin",
    email: "admin@courselab.id",
    phone: "+6281200000000",
    preferredLocale: "id" as const,
  },
];

export const SEED_STUDENTS: StudentProfile[] = [
  {
    id: "stu-alya",
    parentUserId: "user-parent-demo",
    userId: null,
    name: "Alya Putri Wijaya",
    birthDate: "2014-05-12",
    schoolLevel: "SMP Kelas 7",
    languagesOfInterest: ["mandarin", "english"],
    notes: "Preparing for HSK 3 exam this semester.",
    createdAt: 1765000000000,
  },
  {
    id: "stu-bima",
    parentUserId: "user-parent-demo",
    userId: null,
    name: "Bima Pratama Wijaya",
    birthDate: "2017-09-20",
    schoolLevel: "SD Kelas 4",
    languagesOfInterest: ["japanese"],
    notes: "Loves anime and Hiragana reading practice.",
    createdAt: 1765000100000,
  },
  {
    id: "stu-kevin",
    parentUserId: null,
    userId: "user-student-demo",
    name: "Kevin Pratama",
    birthDate: "1999-03-14",
    schoolLevel: "Adult / Working Professional",
    languagesOfInterest: ["japanese"],
    notes: "Targeting JLPT N3 for Tokyo engineering transfer.",
    createdAt: 1765000200000,
  },
];

export const SEED_PROGRESS: StudentProgress[] = [
  {
    studentId: "stu-alya",
    programId: "prog-mandarin",
    programSlug: "mandarin",
    currentLevel: "HSK 3",
    targetLevel: "HSK 4",
    levelProgressPercent: 68,
    skills: {
      listening: 82,
      speaking: 78,
      reading: 85,
      writing: 74,
      vocabulary: 88,
      grammar: 80,
    },
    notes: [
      {
        id: "note-alya-1",
        dateIso: "2026-12-19",
        tutorName: "Laoshi Mei Lin",
        topic: "HSK 3 Bab 8: Struktur 把 (bǎ) & Percakapan Sehari-hari",
        homework: "Latihan 10 kalimat 把 + rekaman audio 2 menit",
        comment: "Pelafalan nada 3 semakin stabil dan Alya berani menjawab spontan.",
      },
      {
        id: "note-alya-2",
        dateIso: "2026-12-12",
        tutorName: "Laoshi Mei Lin",
        topic: "HSK 3 Bab 7: Review Kosakata & Listening Drill",
        homework: "Flashcard 25 kosakata baru",
        comment: "Skor latihan listening 18/20. Sangat konsisten!",
      },
    ],
    tutorSummary:
      "Alya shows strong reading comprehension and steadily improving tone fluency in HSK 3.",
    nextMonthGoal: "Complete HSK 3 mock exam #2 with >= 250/300 and master 80 new Hanzi.",
    lastUpdated: 1766100000000,
  },
  {
    studentId: "stu-bima",
    programId: "prog-japanese",
    programSlug: "japanese",
    currentLevel: "JLPT N5",
    targetLevel: "JLPT N4",
    levelProgressPercent: 45,
    skills: {
      listening: 76,
      speaking: 72,
      reading: 68,
      writing: 65,
      vocabulary: 74,
      grammar: 70,
    },
    notes: [
      {
        id: "note-bima-1",
        dateIso: "2026-12-20",
        tutorName: "Sensei Kenji Sato",
        topic: "Katakana & Partikel は / を / に",
        homework: "Menulis 15 kata Katakana favorit",
        comment: "Bima sangat antusias dan cepat menghafal kosakata lewat cerita bergambar.",
      },
    ],
    tutorSummary:
      "Bima has mastered Hiragana and is progressing well with Katakana and N5 particles.",
    nextMonthGoal: "Complete Katakana chart and practice self-introduction dialogue.",
    lastUpdated: 1766200000000,
  },
  {
    studentId: "stu-kevin",
    programId: "prog-japanese",
    programSlug: "japanese",
    currentLevel: "JLPT N3",
    targetLevel: "JLPT N2",
    levelProgressPercent: 74,
    skills: {
      listening: 84,
      speaking: 79,
      reading: 86,
      writing: 75,
      vocabulary: 83,
      grammar: 82,
    },
    notes: [
      {
        id: "note-kevin-1",
        dateIso: "2026-12-21",
        tutorName: "Sensei Kenji Sato",
        topic: "Keigo & Workplace Email Patterns",
        homework: "Draft 2 formal meeting follow-up emails in Japanese",
        comment: "Strong grasp of Sonkeigo vs Kenjougo transitions during roleplay.",
      },
    ],
    tutorSummary:
      "Kevin is on track for JLPT N3 distinction and transitioning smoothly to N2 reading.",
    nextMonthGoal: "Finish 2 timed Dokkai passages under 15 minutes each.",
    lastUpdated: 1766300000000,
  },
];

export const SEED_ATTENDANCE: AttendanceRecord[] = [
  {
    id: "att-alya-1",
    sessionId: "sess-mandarin-1",
    classId: "cls-mandarin-hsk3-tue",
    studentId: "stu-alya",
    dateIso: "2026-12-19",
    status: "present",
    note: "Active participation in speaking drill",
    tutorId: "tutor-mei-lin",
    createdAt: 1766100000000,
  },
  {
    id: "att-alya-2",
    sessionId: "sess-mandarin-2",
    classId: "cls-mandarin-hsk3-tue",
    studentId: "stu-alya",
    dateIso: "2026-12-12",
    status: "present",
    note: "Completed homework on time",
    tutorId: "tutor-mei-lin",
    createdAt: 1765500000000,
  },
  {
    id: "att-bima-1",
    sessionId: "sess-japanese-1",
    classId: "cls-japanese-n5-wed",
    studentId: "stu-bima",
    dateIso: "2026-12-20",
    status: "present",
    note: "Great energy in Katakana game",
    tutorId: "tutor-kenji-sato",
    createdAt: 1766200000000,
  },
  {
    id: "att-kevin-1",
    sessionId: "sess-japanese-2",
    classId: "cls-japanese-n5-wed",
    studentId: "stu-kevin",
    dateIso: "2026-12-21",
    status: "present",
    note: "Strong Keigo roleplay",
    tutorId: "tutor-kenji-sato",
    createdAt: 1766300000000,
  },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    title: {
      id: "Jadwal Libur Tahun Baru & Kelas Pengganti",
      en: "New Year Holiday Schedule & Make-Up Sessions",
    },
    body: {
      id: "Kelas tanggal 1 Januari libur nasional dan otomatis dijadwalkan ulang tanpa mengurangi kuota sesi bulanan Anda.",
      en: "Classes on January 1st are automatically rescheduled for the national holiday with zero impact on your monthly session quota.",
    },
    active: true,
    createdAt: 1766400000000,
  },
  {
    id: "ann-2",
    title: {
      id: "Pendaftaran Tryout HSK, JLPT & UTBK Bulan Depan Dibuka",
      en: "Next Month HSK, JLPT & UTBK Mock Exams Now Open",
    },
    body: {
      id: "Siswa aktif dapat mengikuti simulasi ujian resmi gratis melalui jadwal kelas masing-masing.",
      en: "Active students can join complimentary full-length mock exams inside their scheduled class tracks.",
    },
    active: true,
    createdAt: 1766000000000,
  },
];
