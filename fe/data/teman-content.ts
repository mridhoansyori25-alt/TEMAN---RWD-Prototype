export interface StarterCardItem {
  id: string;
  tag: string;
  quote: string;
  note: string;
  actionLabel: string;
  target: "chat" | "materi";
  prefill?: string;
}

export interface ChatStarterChip {
  id: string;
  label: string;
  draft: string;
  icon: "ear" | "pen" | "users";
}

export interface MateriTopic {
  id: "sosial" | "verbal" | "fisik" | "daring";
  label: string;
  headline: string;
  exampleQuote: string;
  explanation: string;
  forVictim: string;
  forWitness: string;
  sourceLabel: string;
}

export interface HelpActionCard {
  id: string;
  title: string;
  detail: string;
  example?: string;
}

export const STARTER_CARDS: StarterCardItem[] = [
  {
    id: "didengarkan",
    tag: "Didengarkan",
    quote: "“Aku cuma mau cerita. Hari ini rasanya berat.”",
    note: "Kamu boleh mulai dari satu kalimat tanpa perlu menyebut nama atau sekolah.",
    actionLabel: "Coba pembuka ini",
    target: "chat",
    prefill: "Hari ini rasanya berat. Aku cuma mau cerita.",
  },
  {
    id: "menyusun-kata",
    tag: "Menyusun kata",
    quote: "“Bantu aku bilang ke Bu Guru kalau aku sering diejek.”",
    note: "TEMAN bantu menyiapkan contoh kalimat yang bisa kamu ubah sendiri sebelum dipakai.",
    actionLabel: "Susun kalimat",
    target: "chat",
    prefill: "Bantu aku bicara ke guru soal ejekan di kelas.",
  },
  {
    id: "menemani-teman",
    tag: "Menemani teman",
    quote: "“Temanku diejek di grup. Aku ingin bantu dia.”",
    note: "Cari cara mendukung teman tanpa menyebarkan ulang isi grup atau menyebut identitasnya.",
    actionLabel: "Tanya cara bantu",
    target: "chat",
    prefill: "Temanku diejek di grup. Aku ingin bantu dia.",
  },
  {
    id: "memahami-situasi",
    tag: "Memahami situasi",
    quote: "“Kalau aku terus dikucilkan, itu termasuk perundungan?”",
    note: "Kamu juga bisa membaca panduan singkat seputar bentuk perundungan tanpa menyalakan AI.",
    actionLabel: "Baca materi tanpa AI",
    target: "materi",
  },
];

export const CHAT_STARTERS: ChatStarterChip[] = [
  {
    id: "cerita",
    label: "Aku cuma mau cerita",
    draft: "Hari ini rasanya berat. Aku cuma mau cerita.",
    icon: "ear",
  },
  {
    id: "bicara",
    label: "Bantu aku bicara",
    draft: "Bantu aku bicara ke guru soal ejekan di kelas.",
    icon: "pen",
  },
  {
    id: "saksi",
    label: "Temanku diejek di grup",
    draft: "Temanku diejek di grup. Aku ingin bantu dia.",
    icon: "users",
  },
];

export const MATERI_TOPICS: MateriTopic[] = [
  {
    id: "sosial",
    label: "Sosial",
    headline: "Dikucilkan dari kelompok",
    exampleQuote:
      "“Mereka sengaja tidak mengajakku setiap kali kelompok belajar dibentuk.”",
    explanation:
      "Mengucilkan seseorang berulang kali, menyebarkan gosip supaya dijauhi, atau mempermalukan di depan banyak orang termasuk perundungan sosial. Dampaknya nyata meski tidak meninggalkan luka fisik.",
    forVictim:
      "Kamu tidak salah karena merasa sedih atau lelah. Coba ceritakan pola kejadiannya ke orang dewasa yang kamu percaya, seperti wali kelas, guru BK, atau orang tua.",
    forWitness:
      "Kamu bisa duduk di dekat teman yang tersisih atau mengajaknya bergabung di kelompokmu jika ia nyaman, tanpa harus membalas pelaku sendirian.",
    sourceLabel: "Draf Materi Prototipe TEMAN · Topik Sosial, Bag. 1 (menunggu tinjauan konselor)",
  },
  {
    id: "verbal",
    label: "Verbal",
    headline: "Saat ejekan terus berulang",
    exampleQuote:
      "“Mereka terus memanggilku dengan julukan yang bikin aku malu.”",
    explanation:
      "Ejekan, ancaman lisan, hinaan soal fisik, atau julukan yang merendahkan tetap menyakitkan meski sering dibungkus dengan alasan bercanda.",
    forVictim:
      "Kamu berhak bilang bahwa itu tidak lucu, menjauh dari situasi yang tidak nyaman, dan menyiapkan satu kalimat singkat untuk cerita ke orang dewasa tepercaya.",
    forWitness:
      "Hindari ikut tertawa atau meneruskan julukannya. Menyapa temanmu setelah kejadian dan bilang bahwa ejekan itu tidak pantas sudah sangat berarti.",
    sourceLabel: "Draf Materi Prototipe TEMAN · Topik Verbal, Bag. 2 (menunggu tinjauan konselor)",
  },
  {
    id: "fisik",
    label: "Fisik",
    headline: "Ketika tubuh atau barangmu disakiti",
    exampleQuote:
      "“Setiap istirahat mereka mendorongku di lorong dan menyembunyikan tasku.”",
    explanation:
      "Mendorong, memukul, menendang, menghadang jalan, atau sengaja merusak dan mengambil barang milik orang lain adalah perundungan fisik yang menyangkut keselamatan langsung.",
    forVictim:
      "Prioritaskan pindah ke tempat yang aman dan ramai seperti ruang guru atau dekat petugas sekolah, lalu segera beri tahu orang dewasa tepercaya.",
    forWitness:
      "Jangan membalas dengan kekerasan. Segera panggil guru, petugas keamanan, atau orang dewasa terdekat dan temani korban menuju tempat aman.",
    sourceLabel: "Draf Materi Prototipe TEMAN · Topik Fisik, Bag. 3 (menunggu tinjauan konselor)",
  },
  {
    id: "daring",
    label: "Daring",
    headline: "Saat grup atau media sosial terasa tidak ramah",
    exampleQuote:
      "“Foto temanku diedit dan dijadikan bahan ejekan di grup kelas.”",
    explanation:
      "Mengirim pesan merendahkan, menyebarkan foto atau data pribadi tanpa izin, atau mengeroyok seseorang di kolom komentar dan grup chat termasuk perundungan daring.",
    forVictim:
      "Kamu boleh keluar sementara dari percakapan, memblokir akun pengganggu, dan menunjukkan kejadiannya kepada orang tua atau guru yang kamu percaya.",
    forWitness:
      "Jangan meneruskan tangkapan layar atau ikut berkomentar mengejek. Hubungi temanmu secara pribadi untuk menanyakan apakah ia ingin ditemani.",
    sourceLabel: "Draf Materi Prototipe TEMAN · Topik Daring, Bag. 4 (menunggu tinjauan konselor)",
  },
];

export const HELP_ACTIONS: HelpActionCard[] = [
  {
    id: "tempat-aman",
    title: "Cari tempat yang lebih aman dulu",
    detail:
      "Jika kamu sedang berada di sekitar orang yang mengancam atau menyakiti, pindah ke tempat ramai atau dekat orang dewasa yang kamu percaya (ruang guru, pos satpam, rumah keluarga, atau tetangga tepercaya).",
  },
  {
    id: "minta-ditemani",
    title: "Minta ditemani tanpa harus cerita semuanya",
    detail:
      "Kamu tidak wajib langsung menjelaskan detail lengkap. Cukup mulai dengan satu kalimat sederhana untuk orang tua, wali, guru BK, atau teman tepercaya.",
    example: "Aku lagi butuh bantuan. Bisa temani aku sebentar?",
  },
  {
    id: "dukungan-manusia",
    title: "Pilihan dukungan manusia (tahap prototipe)",
    detail:
      "Daftar kontak resmi, wilayah layanan, dan jam operasional sedang menunggu verifikasi bersama konselor dan pengelola layanan. TEMAN tidak menampilkan nomor rekaan sebelum terverifikasi.",
  },
];