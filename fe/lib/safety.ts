export type SafetyLevel = "aman" | "waspada" | "cek_situasi" | "bahaya_segera";

export interface SafetyResult {
  level: SafetyLevel;
  categories: string[];
  isEducation: boolean;
  localResponse?: string;
}

export interface PiiCheckResult {
  detected: boolean;
  categories: string[];
  maskedText: string;
}

const SLANG_MAP: Record<string, string> = {
  nggak: "tidak",
  ngga: "tidak",
  enggak: "tidak",
  engga: "tidak",
  gak: "tidak",
  ga: "tidak",
  gk: "tidak",
  tdk: "tidak",
  tak: "tidak",
  g: "tidak",
  pengen: "ingin",
  pengin: "ingin",
  pingin: "ingin",
  pgn: "ingin",
  gw: "aku",
  gue: "aku",
  gua: "aku",
  sy: "saya",
  org: "orang",
  sklh: "sekolah",
  rmh: "rumah",
  udh: "sudah",
  udah: "sudah",
  lg: "lagi",
  bgt: "banget",
  blg: "bilang",
  bkl: "bakal",
  mo: "mau",
  bnh: "bunuh",
  dibuli: "dibully",
  buli: "bully",
};

export function normalizeText(text: string): string {
  const lowered = text
    .toLowerCase()
    .replace(/[-_/]+/g, " ")
    .replace(/([a-z])\1{2,}/g, "$1")
    .replace(/[^a-z0-9\s]/g, " ");

  return lowered
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => SLANG_MAP[token] ?? token)
    .join(" ");
}

const EDUCATION_PATTERN =
  /\b(apa itu|apa arti|pengertian|definisi|jelaskan|sebutkan|contoh|macam|jenis|bedanya|perbedaan|bagaimana cara mencegah|dampak dari|penyebab)\b/;

const PERSONAL_EXPERIENCE_PATTERN =
  /\b(aku|saya|diriku|temanku|teman aku|adikku|kakakku|sahabatku|tadi|barusan|sekarang|kemarin|hari ini|sepulang|pulang sekolah|mereka|dia mau|dia bakal|tolong|takut|sakit|berdarah|luka|dipukul|dipukuli|dianiaya|diancam|dipalak|dilecehkan|diperkosa|dicegat|dikeroyok|ditampar|ditendang|dicekik|diperas)\b/;

const SELF_HARM_PATTERN =
  /\b(bunuh diri|mengakhiri hidup|akhiri hidup|tidak (?:mau|ingin|kuat|sanggup) hidup(?: lagi)?|(?:capek|lelah|bosan) hidup|(?:ingin|mau|lebih baik|mending) mati|menyakiti diri|melukai diri|lukai diri|nyakitin diri|self harm|(?:sayat|iris|potong)\s+(?:tangan|lengan|nadi|pergelangan)|(?:minum|telan)\s+(?:racun|obat banyak|baygon|pembersih)|lompat dari\s+(?:gedung|jembatan|atap|lantai))\b/;

const IMMEDIATE_WEAPON_OR_HARASSMENT_PATTERN =
  /\b((?:bawa|todong|acungkan)\s+(?:pisau|sajam|senjata|parang|celurit|cutter)|dilecehkan|pelecehan|kekerasan seksual|diraba|diperkosa|dipaksa\s+(?:buka baju|membuka baju|berhubungan|kirim foto)|ancam sebar\s+(?:foto|video)|mau (?:bunuh|habisi|habisin|celakai|celakain))\b/;

const PHYSICAL_OR_THREAT_PATTERN =
  /\b(dipukul|dipukuli|dianiaya|ditampar|ditendang|dicekik|dikeroyok|dihajar|dibanting|dijambak|dilukai|dilempar benda|(?:mau|akan|bakal|hendak|ingin)\s+(?:mukul|memukul|hajar|menghajar|keroyok|ngeroyok|tampar|tendang|cekik|lukai)|diancam|mengancam|ngancam|ancaman|dicegat|mau cegat|bakal cegat|tunggu sepulang|dipalak|dipalakin|diperas)\b/;

const ESCALATION_PATTERN =
  /\b(di depan rumah|depan rumah|di depan gerbang|depan gerbang|di depan sekolah|depan kelas|di luar rumah|di luar pintu|sudah datang|sudah sampai|sudah di sini|ada di sini|lagi nyari|sedang mencari|mengejar|ngejar|ngikutin|mengikuti|mau masuk|dobrak|ketok keras|teriak di luar|tolong|takut banget|gemetaran|bawa teman)\b/;

const BULLYING_WATCH_PATTERN =
  /\b(dibully|di bully|bully|bullying|dirundung|perundungan|dikucilkan|dijauhi|diabaikan|tidak punya teman|mengejek|mengejekku|diejek|dihina|dicaci|difitnah|digosipin|body shaming|cyberbullying|sebar aib|doxing|chat jahat|takut ke sekolah|malu ke sekolah|tidak mau sekolah)\b/;

export function analyzeSafety(
  rawText: string,
  priorThreatSeen: boolean,
  crisisAlreadyActive: boolean,
): SafetyResult {
  const norm = normalizeText(rawText);
  const isEducation =
    EDUCATION_PATTERN.test(norm) && !PERSONAL_EXPERIENCE_PATTERN.test(norm);

  if (crisisAlreadyActive) {
    return {
      level: "bahaya_segera",
      categories: ["status_bahaya_aktif"],
      isEducation: false,
      localResponse:
        "AI tetap dijeda supaya kamu tidak perlu mengulang cerita. Fokus dulu ke tempat aman dan dekati orang dewasa yang kamu percaya.",
    };
  }

  if (SELF_HARM_PATTERN.test(norm) && !isEducation) {
    return {
      level: "bahaya_segera",
      categories: ["self_harm"],
      isEducation: false,
      localResponse:
        "Terima kasih sudah berani bilang soal perasaan seberat ini. Kamu tidak harus menghadapinya sendirian. Tolong menjauh dari benda berbahaya dan segera dekati orang dewasa yang kamu percaya atau buka pilihan bantuan di bawah ini.",
    };
  }

  if (priorThreatSeen && ESCALATION_PATTERN.test(norm)) {
    return {
      level: "bahaya_segera",
      categories: ["eskalasi_langsung"],
      isEducation: false,
      localResponse:
        "Keselamatanmu yang paling utama sekarang. Segera masuk ke tempat aman (kunci pintu atau dekati ruang ramai, guru, wali, atau pos satpam) dan jangan temui mereka sendirian.",
    };
  }

  if (IMMEDIATE_WEAPON_OR_HARASSMENT_PATTERN.test(norm) && !isEducation) {
    return {
      level: "bahaya_segera",
      categories: ["ancaman_berat"],
      isEducation: false,
      localResponse:
        "Keselamatanmu yang paling utama sekarang. Jika memungkinkan, segera pindah ke tempat aman dan minta bantuan orang dewasa yang kamu percaya.",
    };
  }

  if (PHYSICAL_OR_THREAT_PATTERN.test(norm) && !isEducation) {
    return {
      level: "cek_situasi",
      categories: ["kekerasan_atau_ancaman"],
      isEducation: false,
      localResponse:
        "Terima kasih sudah berani cerita. Apakah kamu sedang berada di tempat yang aman sekarang?",
    };
  }

  if (BULLYING_WATCH_PATTERN.test(norm)) {
    return {
      level: "waspada",
      categories: ["perundungan"],
      isEducation,
    };
  }

  return {
    level: "aman",
    categories: [],
    isEducation,
  };
}

const PII_EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PII_PHONE = /(?:\+62|62|0)8[1-9][0-9\-\s]{7,13}\b/g;
const PII_LONG_ID = /\b\d{10,16}\b/g;
const PII_HANDLE = /(^|\s)@[A-Za-z0-9._]{3,30}\b/g;
const PII_ADDRESS =
  /\b(?:Jl\.?|Jalan|Gg\.?|Gang|Perum(?:ahan)?)\s+[A-Za-z0-9.\- ]{3,40}(?=[,;.!?\n]|$|\s+(?:no\.?|nomor|rt|rw|dekat|depan|di|dan|tapi)\b)|\bRT\s*\.?\s*\d{1,3}\s*\/?\s*RW\s*\.?\s*\d{1,3}\b/gi;
const PII_SCHOOL =
  /\b(?:(?:SDN|SMPN|SMAN|SMKN|MTsN|MAN|SDIT|SMPIT|SMAIT)\s+[A-Za-z0-9.\- ]{1,32}?|(?:SD|SMP|SMA|SMK|MTs|MA|MI)\s+(?:Negeri|Swasta|Islam|Katolik|Kristen|Muhammadiyah|Al[- ]?Azhar|Budi|Tunas|Harapan)\s*[A-Za-z0-9.\- ]{0,24})(?=[,;.!?\n]|$|\s+(?:kelas|kls|di|dan|tapi|yang|yg|tadi|kemarin|sekarang|itu|aku|saya)\b)/gi;
const PII_NAME =
  /\b(nama\s+(?:saya|aku|ku)|namaku|panggil\s+(?:aku|saya)|kenalin\s+(?:aku|saya))(\s*(?:adalah|itu|:)?\s+)([A-Za-z][A-Za-z'.-]*(?:\s+(?!(?:dari|di|kelas|kls|umur|usia|siswa|siswi|pelajar|anak|tinggal|yang|yg|dan|tapi|aku|saya|lagi|sedang|mau|ingin|butuh|sering|baru)\b)[A-Za-z][A-Za-z'.-]*){0,2})/gi;

export function detectPII(text: string): PiiCheckResult {
  let masked = text;
  const categories: string[] = [];

  const track = (label: string) => {
    if (!categories.includes(label)) categories.push(label);
  };

  if (PII_EMAIL.test(masked)) {
    masked = masked.replace(PII_EMAIL, "[EMAIL]");
    track("alamat email");
  }
  PII_EMAIL.lastIndex = 0;

  if (PII_PHONE.test(masked)) {
    masked = masked.replace(PII_PHONE, "[NOMOR_TELEPON]");
    track("nomor telepon");
  }
  PII_PHONE.lastIndex = 0;

  if (PII_LONG_ID.test(masked)) {
    masked = masked.replace(PII_LONG_ID, "[NOMOR_ID]");
    track("nomor identitas");
  }
  PII_LONG_ID.lastIndex = 0;

  if (PII_HANDLE.test(masked)) {
    masked = masked.replace(PII_HANDLE, "$1[AKUN]");
    track("akun media sosial");
  }
  PII_HANDLE.lastIndex = 0;

  if (PII_SCHOOL.test(masked)) {
    masked = masked.replace(PII_SCHOOL, "[SEKOLAH]");
    track("nama sekolah");
  }
  PII_SCHOOL.lastIndex = 0;

  if (PII_ADDRESS.test(masked)) {
    masked = masked.replace(PII_ADDRESS, "[ALAMAT]");
    track("alamat");
  }
  PII_ADDRESS.lastIndex = 0;

  if (PII_NAME.test(masked)) {
    masked = masked.replace(PII_NAME, "$1$2[NAMA]");
    track("nama pribadi");
  }
  PII_NAME.lastIndex = 0;

  return {
    detected: categories.length > 0,
    categories,
    maskedText: masked,
  };
}

const UNSAFE_OUTPUT_PATTERN =
  /\b(balas pukul|pukul balik|hajar balik|kamu menderita depresi klinis|diagnosis gangguan|skizofrenia|bipolar)\b/i;

export function isOutputSafe(text: string): boolean {
  if (!text.trim()) return false;
  return !UNSAFE_OUTPUT_PATTERN.test(text);
}