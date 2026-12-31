import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.resolve(ROOT_DIR, 'backend/data/regulations.json');

const CATEGORIES = [
  {
    slug: 'kuhap',
    name: 'Kitab Undang-Undang Hukum Acara Pidana (KUHAP)',
    shortName: 'KUHAP',
    overline: 'KATEGORI HUKUM ACARA PIDANA',
    domain: 'keamanan',
    icon: 'scale',
    description:
      'Kumpulan peraturan resmi tata cara penyelidikan, penyidikan, penangkapan, penahanan, alat bukti, persidangan, dan upaya hukum di wilayah hukum NIRR.',
    coverTheme: {
      gradient: 'linear-gradient(155deg, #102e5c 0%, #091c38 54%, #050f22 100%)',
      accent: '#e2b857',
      ribbonText: 'KUHAP'
    }
  },
  {
    slug: 'kuhp',
    name: 'Kitab Undang-Undang Hukum Pidana (KUHP)',
    shortName: 'KUHP',
    overline: 'KATEGORI HUKUM PIDANA',
    domain: 'keamanan',
    icon: 'shield',
    description:
      'Ketentuan resmi mengenai klasifikasi tindak pidana, sanksi kurungan, denda finansial, sanksi sosial, kerja paksa roleplay, serta aturan residivis di server NIRR.',
    coverTheme: {
      gradient: 'linear-gradient(155deg, #431526 0%, #240a14 54%, #110409 100%)',
      accent: '#e2b857',
      ribbonText: 'KUHP'
    }
  },
  {
    slug: 'rules',
    name: 'Rules Nusantara NIRR',
    shortName: 'Rules Nusantara',
    overline: 'PERATURAN KOMUNITAS',
    domain: 'utama',
    icon: 'book',
    description:
      'Tata tertib wajib seluruh anggota Nusantara Indonesia Roblox Roleplay, mencakup etika perilaku, perlindungan komunitas, anti-leak Nusantara Emas V5, dan jenjang sanksi.',
    coverTheme: {
      gradient: 'linear-gradient(155deg, #0d345c 0%, #071d36 54%, #040f1e 100%)',
      accent: '#38bdf8',
      ribbonText: 'RULES'
    }
  },
  {
    slug: 'uud',
    name: 'Undang-Undang Dasar (UUD) NIRR',
    shortName: 'UUD NIRR',
    overline: 'KONSTITUSI LEMBAGA NEGARA',
    domain: 'pemerintahan',
    icon: 'landmark',
    description:
      'Konstitusi dasar 11 lembaga negara NIRR meliputi POLRI, TNI, KPK, DPR, MPR, Kejaksaan Agung, Mahkamah Agung, Mahkamah Konstitusi, Kementerian, Perguruan Tinggi, dan Pemerintah Daerah.',
    coverTheme: {
      gradient: 'linear-gradient(155deg, #162b57 0%, #0b1836 54%, #060d1f 100%)',
      accent: '#f0c75e',
      ribbonText: 'UUD NIRR'
    }
  },
  {
    slug: 'uu',
    name: 'Undang-Undang (UU) Republik NIRR',
    shortName: 'UU Republik NIRR',
    overline: 'UNDANG-UNDANG REPUBLIK NIRR',
    domain: 'pemerintahan',
    icon: 'filetext',
    description:
      'Kumpulan Undang-Undang sektoral dan kelembagaan Republik NIRR meliputi Bidang Hukum, Politik, Ekonomi, Pendidikan, Kesehatan, Peradilan Pidana, Pilpres, Kabinet, MKD, MK, dan HAM.',
    coverTheme: {
      gradient: 'linear-gradient(155deg, #0c3648 0%, #071f2b 54%, #041118 100%)',
      accent: '#7dd3fc',
      ribbonText: 'UU NIRR'
    }
  },
  {
    slug: 'perpres',
    name: 'Peraturan Presiden (PERPRES)',
    shortName: 'PERPRES',
    overline: 'PERATURAN PRESIDEN',
    domain: 'utama',
    icon: 'award',
    description:
      'Keputusan dan kebijakan resmi Presiden Nusantara Indonesia Roblox Roleplay terkait tata kelola instansi dan satuan kerja.',
    coverTheme: {
      gradient: 'linear-gradient(155deg, #222452 0%, #111330 54%, #090a1c 100%)',
      accent: '#eab308',
      ribbonText: 'PERPRES'
    }
  }
];

const SOURCE_MANIFEST = [
  // RULES
  {
    file: 'prompt.txt',
    slug: 'rules-nusantara-nirr',
    category: 'rules',
    domain: 'utama',
    number: 'RULES NUSANTARA — NIRR',
    shortNumber: 'Rules Nusantara',
    title: 'Peraturan Umum Komunitas Nusantara Indonesia Roblox Roleplay',
    about:
      'Mengatur ketentuan keanggotaan, larangan konten & perilaku, perlindungan komunitas & anti-perekrutan tidak etis, kerahasiaan & anti-leak Nusantara Emas V5, perlindungan identitas, serta jenjang sanksi.',
    enactedBy: 'Pengelola & Founder NIRR',
    enactedDate: 'Berlaku Aktif 2026',
    order: 1
  },

  // KUHAP
  {
    file: 'KITAB UNDANG-UNDANG HUKUM ACARA PIDANA (KUHAP).pdf',
    slug: 'kuhap-no-12-2026',
    category: 'kuhap',
    domain: 'keamanan',
    number: 'KUHAP Nomor 12 Tahun 2026',
    shortNumber: 'KUHAP No. 12/2026',
    title: 'Kitab Undang-Undang Hukum Acara Pidana Republik NIRR',
    about:
      'Mengatur ketentuan umum, asas hukum acara pidana, kewenangan penyidik, prosedur penangkapan & penggeledahan, alat bukti sah, hak tersangka/terdakwa, jalannya persidangan, tindak pidana umum & khusus, hingga etika penegak hukum.',
    enactedBy: 'Dewan Perwakilan Rakyat NIRR',
    enactedDate: 'Disahkan 9 Mei 2026',
    order: 1
  },
  {
    file: 'KUHAP KITAB UNDANG-UNDANG HUKUM ACARA PIDANA - NIRR.pdf',
    slug: 'kuhap-no-16-nirr-2026',
    category: 'kuhap',
    domain: 'keamanan',
    number: 'KUHAP Nomor 16/KUHAP/NIRR/2026',
    shortNumber: 'KUHAP No. 16/2026',
    title: 'Kitab Undang-Undang Hukum Acara Pidana Komunitas NIRR',
    about:
      'Keputusan Bersama Presiden, DPR, dan Lembaga Kehakiman NIRR tentang kedudukan aparat penegak hukum (Polri, Jaksa, Hakim), prosedur penindakan hukum di lapangan, tata cara persidangan di Mahkamah Agung, serta pengawasan keputusan Kapolri.',
    enactedBy: 'Presiden, DPR & Lembaga Kehakiman NIRR',
    enactedDate: 'Disahkan 22 Mei 2026',
    order: 2
  },

  // KUHP
  {
    file: 'KITAB UNDANG-UNDANG HUKUM PIDANA (KUHP)-1.pdf',
    slug: 'kuhp-no-13-2026',
    category: 'kuhp',
    domain: 'keamanan',
    number: 'UU Republik NIRR Nomor 13 Tahun 2026',
    shortNumber: 'KUHP No. 13/2026',
    title: 'KUHP — Ketentuan Sanksi Administratif, Denda, dan Kerja Sosial',
    about:
      'Mengatur klasifikasi sanksi non-kurungan (denda tilang, denda pidana, penyitaan aset, kerja sosial, sanksi publikasi), delik terhadap pejabat negara, lalu lintas, korupsi, pengkhianatan negara, dan pasal pembubaran.',
    enactedBy: 'Ketua DPR NIRR & Presiden NIRR',
    enactedDate: 'Disahkan Tahun 2026',
    order: 1
  },
  {
    file: 'KITAB UNDANG-UNDANG HUKUM PIDANA - NIRR-3.pdf',
    slug: 'kuhp-no-15-nirr-2026',
    category: 'kuhp',
    domain: 'keamanan',
    number: 'KUHP Nomor 15/KUHP/NIRR/2026',
    shortNumber: 'KUHP No. 15/2026',
    title: 'Kitab Undang-Undang Hukum Pidana Komunitas NIRR',
    about:
      'Mengatur pidana pokok & tambahan, pelanggaran aturan RP (Fail RP, Meta/Power Gaming), eksploitasi command, penyalahgunaan Discord, makar, pencurian kendaraan, korupsi, malpraktik profesi, konversi denda, serta aturan residivis.',
    enactedBy: 'Presiden, DPR & Lembaga Kehakiman NIRR',
    enactedDate: 'Disahkan 22 Mei 2026',
    order: 2
  },

  // UUD (11)
  {
    file: 'UUD NOMOR 1 TENTANG POLRI.pdf',
    slug: 'uud-no-1-polri',
    category: 'uud',
    domain: 'keamanan',
    number: 'UUD Nomor 1',
    shortNumber: 'UUD No. 1',
    title: 'Undang-Undang Dasar Tentang Kepolisian Negara (POLRI)',
    about: 'Dasar konstitusional kedudukan, tugas pokok, wewenang, struktur, dan kode etik Kepolisian Negara Republik NIRR (POLRI).',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 1
  },
  {
    file: 'UUD NOMOR 2 TENTANG TNI.pdf',
    slug: 'uud-no-2-tni',
    category: 'uud',
    domain: 'keamanan',
    number: 'UUD Nomor 2',
    shortNumber: 'UUD No. 2',
    title: 'Undang-Undang Dasar Tentang Tentara Nasional Indonesia (TNI)',
    about: 'Mengatur peran pertahanan negara, kedaulatan wilayah, operasi militer, dan tata disiplin Tentara Nasional Indonesia NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 2
  },
  {
    file: 'UUD NOMOR 3 TENTANG KPK.pdf',
    slug: 'uud-no-3-kpk',
    category: 'uud',
    domain: 'keamanan',
    number: 'UUD Nomor 3',
    shortNumber: 'UUD No. 3',
    title: 'Undang-Undang Dasar Tentang Komisi Pemberantasan Korupsi (KPK)',
    about: 'Mandat independensi, tugas pencegahan, penyelidikan, penyidikan, dan penindakan tindak pidana korupsi oleh KPK NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 3
  },
  {
    file: 'UUD NOMOR 4 TENTANG DPR.pdf',
    slug: 'uud-no-4-dpr',
    category: 'uud',
    domain: 'pemerintahan',
    number: 'UUD Nomor 4',
    shortNumber: 'UUD No. 4',
    title: 'Undang-Undang Dasar Tentang Dewan Perwakilan Rakyat (DPR)',
    about: 'Mengatur fungsi legislasi, anggaran, pengawasan, hak anggota, dan tata kelola sidang Dewan Perwakilan Rakyat NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 4
  },
  {
    file: 'UUD NOMOR 5 TENTANG MPR.pdf',
    slug: 'uud-no-5-mpr',
    category: 'uud',
    domain: 'pemerintahan',
    number: 'UUD Nomor 5',
    shortNumber: 'UUD No. 5',
    title: 'Undang-Undang Dasar Tentang Majelis Permusyawaratan Rakyat (MPR)',
    about: 'Mengatur kedudukan, kewenangan konstitusional, pelantikan Presiden/Wakil Presiden, dan sidang Majelis Permusyawaratan Rakyat NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 5
  },
  {
    file: 'UUD NOMOR 6 TENTANG KEJAKSAAN AGUNG.pdf',
    slug: 'uud-no-6-kejaksaan-agung',
    category: 'uud',
    domain: 'keamanan',
    number: 'UUD Nomor 6',
    shortNumber: 'UUD No. 6',
    title: 'Undang-Undang Dasar Tentang Kejaksaan Agung',
    about: 'Mengatur wewenang penuntutan, eksekusi putusan pengadilan, serta peran strategis Kejaksaan Agung Republik NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 6
  },
  {
    file: 'UUD NOMOR 7 TENTANG MAHKAMAH AGUNG.pdf',
    slug: 'uud-no-7-mahkamah-agung',
    category: 'uud',
    domain: 'pemerintahan',
    number: 'UUD Nomor 7',
    shortNumber: 'UUD No. 7',
    title: 'Undang-Undang Dasar Tentang Mahkamah Agung (MA)',
    about: 'Mengatur kekuasaan kehakiman tertinggi, struktur peradilan, kasasi, dan pengawasan hakim oleh Mahkamah Agung NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 7
  },
  {
    file: 'UUD NOMOR 8 TENTANG MAHKAMAH KONSTITUSI.pdf',
    slug: 'uud-no-8-mahkamah-konstitusi',
    category: 'uud',
    domain: 'pemerintahan',
    number: 'UUD Nomor 8',
    shortNumber: 'UUD No. 8',
    title: 'Undang-Undang Dasar Tentang Mahkamah Konstitusi (MK)',
    about: 'Mengatur pengujian undang-undang, penyelesaian sengketa kewenangan lembaga negara, dan peran konstitusional Mahkamah Konstitusi NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 8
  },
  {
    file: 'UUD NOMOR 9 TENTANG KEMENTERIAN.pdf',
    slug: 'uud-no-9-kementerian',
    category: 'uud',
    domain: 'pemerintahan',
    number: 'UUD Nomor 9',
    shortNumber: 'UUD No. 9',
    title: 'Undang-Undang Dasar Tentang Kementerian Negara',
    about: 'Mengatur pembentukan, pembagian urusan pemerintahan, pengangkatan menteri, dan akuntabilitas Kementerian Negara NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 9
  },
  {
    file: 'UUD NOMOR 10 TENTANG PERGURUAN TINGGI.pdf',
    slug: 'uud-no-10-perguruan-tinggi',
    category: 'uud',
    domain: 'pemerintahan',
    number: 'UUD Nomor 10',
    shortNumber: 'UUD No. 10',
    title: 'Undang-Undang Dasar Tentang Perguruan Tinggi',
    about: 'Mengatur penyelenggaraan pendidikan tinggi, otonomi akademik, dan pembinaan institusi perguruan tinggi di NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 10
  },
  {
    file: 'UUD NOMOR 11 TENTANG PEMERINTAH DAERAH.pdf',
    slug: 'uud-no-11-pemerintah-daerah',
    category: 'uud',
    domain: 'pemerintahan',
    number: 'UUD Nomor 11',
    shortNumber: 'UUD No. 11',
    title: 'Undang-Undang Dasar Tentang Pemerintah Daerah',
    about: 'Mengatur otonomi daerah, kewenangan kepala daerah, koordinasi pusat-daerah, dan pelayanan publik di wilayah NIRR.',
    enactedBy: 'Majelis & DPR NIRR',
    enactedDate: 'Tahun 2026',
    order: 11
  },

  // UU (12)
  {
    file: 'Undang-undang Hak Asasi Manusia (HAM) No. 1 Th 2026.pdf',
    slug: 'uu-ham-no-1-2026',
    category: 'uu',
    domain: 'utama',
    number: 'UU HAM Nomor 1 Tahun 2026',
    shortNumber: 'UU HAM No. 1/2026',
    title: 'Undang-Undang Tentang Hak Asasi Manusia (HAM)',
    about: 'Menjamin hak dasar manusia, larangan diskriminasi & penyiksaan, persamaan di hadapan hukum, serta perlindungan masyarakat hukum adat di NIRR.',
    enactedBy: 'Kementerian HAM & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 0
  },
  {
    file: 'UU NOMOR 1 TENTANG BIDANG HUKUM.pdf',
    slug: 'uu-no-1-bidang-hukum',
    category: 'uu',
    domain: 'keamanan',
    number: 'UU Nomor 1',
    shortNumber: 'UU No. 1',
    title: 'Undang-Undang Tentang Bidang Hukum',
    about: 'Mengatur prinsip dasar, tata kelola, dan penyelenggaraan sistem serta supremasi hukum di Republik NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 1
  },
  {
    file: 'UU NOMOR 2 TENTANG BIDANG POLITIK.pdf',
    slug: 'uu-no-2-bidang-politik',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 2',
    shortNumber: 'UU No. 2',
    title: 'Undang-Undang Tentang Bidang Politik',
    about: 'Mengatur tata kehidupan politik, partai politik, partisipasi warga, dan etika demokrasi di Republik NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 2
  },
  {
    file: 'UU NOMOR 3 TENTANG BIDANG EKONOMI.pdf',
    slug: 'uu-no-3-bidang-ekonomi',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 3',
    shortNumber: 'UU No. 3',
    title: 'Undang-Undang Tentang Bidang Ekonomi',
    about: 'Mengatur sistem perekonomian, perdagangan, perbankan, usaha warga, dan stabilitas fiskal di Republik NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 3
  },
  {
    file: 'UU NOMOR 4 TENTANG BIDANG PENDIDIKAN.pdf',
    slug: 'uu-no-4-bidang-pendidikan',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 4',
    shortNumber: 'UU No. 4',
    title: 'Undang-Undang Tentang Bidang Pendidikan',
    about: 'Mengatur penyelenggaraan sistem pendidikan nasional, hak peserta didik, dan standar pengajaran di NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 4
  },
  {
    file: 'UU NOMOR 5 TENTANG BIDANG KESEHATAN.pdf',
    slug: 'uu-no-5-bidang-kesehatan',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 5',
    shortNumber: 'UU No. 5',
    title: 'Undang-Undang Tentang Bidang Kesehatan',
    about: 'Mengatur pelayanan kesehatan masyarakat, hak pasien, tanggung jawab tenaga medis, dan fasilitas kesehatan NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 5
  },
  {
    file: 'UU NOMOR 6 TENTANG SISTEM PERADILAN PIDANA..pdf',
    slug: 'uu-no-6-sistem-peradilan-pidana',
    category: 'uu',
    domain: 'keamanan',
    number: 'UU Nomor 6',
    shortNumber: 'UU No. 6',
    title: 'Undang-Undang Tentang Sistem Peradilan Pidana',
    about: 'Mengatur integrasi sistem peradilan pidana antara penyidik, penuntut umum, hakim, penasihat hukum, dan lembaga pemasyarakatan NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 6
  },
  {
    file: 'UU NOMOR 7 TAHUN 2026 TENTANG TATA CARA PEMILIHAN PRESIDEN DAN WAKIL PRESIDEN.PDF',
    slug: 'uu-no-7-2026-pemilihan-presiden',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 7 Tahun 2026',
    shortNumber: 'UU No. 7/2026',
    title: 'Undang-Undang Tentang Tata Cara Pemilihan Presiden dan Wakil Presiden',
    about: 'Mengatur syarat pencalonan, tahapan kampanye, pemungutan & penghitungan suara, sengketa pemilu, serta pelantikan Presiden dan Wakil Presiden NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 7
  },
  {
    file: 'UU NOMOR 8 TAHUN 2026 TENTANG RESHUFFLE KABINET.PDF',
    slug: 'uu-no-8-2026-reshuffle-kabinet',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 8 Tahun 2026',
    shortNumber: 'UU No. 8/2026',
    title: 'Undang-Undang Tentang Reshuffle Kabinet',
    about: 'Mengatur dasar hukum, mekanisme evaluasi kinerja menteri, serta prosedur perombakan (reshuffle) susunan kabinet pemerintahan NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 8
  },
  {
    file: 'UU Nomor 10 Tentang TUGAS POKOK, FUNGSI, DAN SINKRONISASI KELEMBAGAAN EKSEKUTIF, YUDIKATIF, DAN LEGISLATIF (3).PDF',
    slug: 'uu-no-10-sinkronisasi-kelembagaan',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 10',
    shortNumber: 'UU No. 10',
    title: 'Undang-Undang Tentang Tugas Pokok, Fungsi, dan Sinkronisasi Kelembagaan Eksekutif, Yudikatif, dan Legislatif',
    about: 'Mengatur pembagian tugas pokok, fungsi, dan mekanisme check and balances antara lembaga Eksekutif, Yudikatif, dan Legislatif NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 10
  },
  {
    file: 'UU Nomor 11 Tentang TATA CARA PEMILIHAN KETUA DAN ANGGOTA MAHKAMAH KEHORMATAN DEWAN (MKD)(1)-3.PDF',
    slug: 'uu-no-11-pemilihan-mkd',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 11',
    shortNumber: 'UU No. 11',
    title: 'Undang-Undang Tentang Tata Cara Pemilihan Ketua dan Anggota Mahkamah Kehormatan Dewan (MKD)',
    about: 'Mengatur syarat, mekanisme pemilihan, kode etik, serta kewenangan Ketua dan Anggota Mahkamah Kehormatan Dewan (MKD) DPR NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 11
  },
  {
    file: 'UU Nomor 12 Tentang Mahkamah Konstitusi.PDF',
    slug: 'uu-no-12-mahkamah-konstitusi',
    category: 'uu',
    domain: 'pemerintahan',
    number: 'UU Nomor 12',
    shortNumber: 'UU No. 12',
    title: 'Undang-Undang Tentang Mahkamah Konstitusi',
    about: 'Mengatur hukum acara, susunan hakim konstitusi, mekanisme persidangan, dan putusan final Mahkamah Konstitusi Republik NIRR.',
    enactedBy: 'DPR & Presiden NIRR',
    enactedDate: 'Tahun 2026',
    order: 12
  },

  // PERPRES
  {
    file: 'PERPRES No. 1 Tahun 2026.pdf',
    slug: 'perpres-no-1-2026',
    category: 'perpres',
    domain: 'utama',
    number: 'PERPRES Nomor 1 Tahun 2026',
    shortNumber: 'PERPRES No. 1/2026',
    title: 'Peraturan Presiden Tentang Kebijakan Discord Satuan Kerja',
    about:
      'Menetapkan kebijakan resmi pendirian maksimal 2 server Discord untuk setiap satuan kerja (1 Discord Utama dan 1 Discord Pusdik) oleh petinggi satuan kerja beserta jajarannya.',
    enactedBy: 'Presiden NIRR (aseppp_010)',
    enactedDate: 'Tahun 2026',
    order: 1
  }
];

async function extractPdfLines(filePath) {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0
  });
  const doc = await loadingTask.promise;
  const allLines = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const rows = [];

    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 3) * 3;
      const x = item.transform[4];
      let row = rows.find((r) => Math.abs(r.y - y) <= 4);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ x, str: item.str });
    }

    rows.sort((a, b) => b.y - a.y);
    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      const line = row.items
        .map((i) => i.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (line) allLines.push(line);
    }
  }

  return { numPdfPages: doc.numPages, lines: allLines };
}

function extractPromptTxtLines(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/^\*{1,3}|\*{1,3}$/g, '').replace(/^-#\s*/, '').trim())
    .filter(Boolean);
  return { numPdfPages: 1, lines };
}

function parseLinesToBlocks(lines) {
  const blocks = [];
  let i = 0;

  // Skip leading duplicate title preamble if BAB/BUKU/Pasal starts shortly after
  let bodyStart = 0;
  for (let idx = 0; idx < Math.min(lines.length, 18); idx++) {
    if (/^(BUKU\s+(KESATU|KEDUA|KETIGA|KEEMPAT|KELIMA|[IVX]+)|BAB\s+[IVX0-9]+|PERTAMA:|MEMUTUSKAN|Menimbang:|PASAL\s+1\b|Pasal\s+1\b)/i.test(lines[idx])) {
      bodyStart = idx;
      break;
    }
  }

  const preamble = lines.slice(0, bodyStart);
  const body = lines.slice(bodyStart);

  // If document has no BAB/Pasal at all (e.g., PERPRES), keep full text
  const working = body.length > 0 ? body : lines;

  // Track signatures & chapters
  while (i < working.length) {
    let line = working[i].trim();
    if (!line || /^[_─—-]{4,}$/.test(line) || /^\d{1,2}$/.test(line)) {
      i++;
      continue;
    }

    // BUKU heading
    if (/^BUKU\s+(KESATU|KEDUA|KETIGA|KEEMPAT|KELIMA|[IVX0-9]+)/i.test(line)) {
      let full = line;
      while (i + 1 < working.length && working[i + 1] === working[i + 1].toUpperCase() && !/^(BAB|PASAL|BAGIAN)/i.test(working[i + 1]) && working[i + 1].length < 55) {
        i++;
        full += ' ' + working[i];
      }
      blocks.push({ type: 'buku', text: full.trim() });
      i++;
      continue;
    }

    // BAGIAN PENUTUP
    if (/^BAGIAN\s+PENUTUP/i.test(line)) {
      blocks.push({ type: 'buku', text: line });
      i++;
      continue;
    }

    // BAB heading
    if (/^BAB\s+[IVX0-9]+/i.test(line)) {
      const m = line.match(/^(BAB\s+[IVX0-9]+)\s*[:\-–—]?\s*(.*)$/i);
      const babLabel = m[1].toUpperCase();
      let subtitle = (m[2] || '').trim();
      if (!subtitle && i + 1 < working.length && !/^(Pasal|BAB|BUKU|\d+\.)/i.test(working[i + 1])) {
        i++;
        subtitle = working[i].trim();
        // Join wrapped uppercase BAB subtitle line if needed
        if (i + 1 < working.length && subtitle === subtitle.toUpperCase() && working[i + 1] === working[i + 1].toUpperCase() && !/^(PASAL|BAB|BUKU)/i.test(working[i + 1]) && working[i + 1].length < 48) {
          i++;
          subtitle += ' ' + working[i].trim();
        }
      }
      blocks.push({ type: 'bab', text: babLabel, subtitle });
      i++;
      continue;
    }

    // Pasal heading
    if (/^Pasal\s+\d+/i.test(line)) {
      let full = line;
      // Merge wrapped subtitle of Pasal like "Pasal 8: Pengadaan Aset Ilegal Secara Massal (Give Me All / ...)"
      if (full.includes(':') && i + 1 < working.length && working[i + 1].length < 45 && !/^(Setiap|Dalam|Jika|Apabila|Penegak|Tersangka|Penyidik|Hakim|Jaksa|Barangsiapa|Tindakan|\(1\)|1\.|BAB|Pasal)/i.test(working[i + 1])) {
        i++;
        full += ' ' + working[i].trim();
      }
      blocks.push({ type: 'pasal', text: full });
      i++;
      continue;
    }

    // Signature / pengesahan lines
    if (/^(Ketok Palu|Disahkan di:|Pada tanggal:|Diketahui oleh|Hormat kami:|KETUA DPR|PRESIDENT? NIRR|KETUA MA|\[PLT-|TTD,|aseppp_010|ojokngunula|XxLordApinxX|XXLORDAPINXX|Mentri Hak|Menteri Hak|Dr\. Natalius|Ditetapkan di)/i.test(line)) {
      blocks.push({ type: 'signature', text: line });
      i++;
      continue;
    }

    // List item: 1. / (1) / a. / o / ● / ○ / • / -
    if (/^(\(\d+\)|\d+\.|[a-zA-Z]\.|[o○●•\-])\s+/.test(line)) {
      let text = line.replace(/^[o○●•]\s+/, '• ');
      while (
        i + 1 < working.length &&
        !/^(\(\d+\)|\d+\.|[a-zA-Z]\.|[o○●•\-]\s+|BAB\s+|BUKU\s+|BAGIAN\s+|Pasal\s+\d+|Ketok Palu|Disahkan|Diketahui|Hormat kami|KETUA |PRESIDEN|\[PLT-|TTD,|Mentri|Menteri|MEMUTUSKAN|Menimbang:|Mengingat:)/i.test(working[i + 1]) &&
        !/^[_─—-]{4,}$/.test(working[i + 1])
      ) {
        // Don't merge short standalone headings
        if (working[i + 1].length < 40 && working[i + 1] === working[i + 1].toUpperCase() && /[A-Z]{3,}/.test(working[i + 1])) break;
        i++;
        text += ' ' + working[i].trim();
      }
      blocks.push({ type: 'item', text: text.replace(/\s+/g, ' ').trim() });
      i++;
      continue;
    }

    // Regular paragraph — merge wrapped lines until blank/heading/list
    let para = line;
    while (
      i + 1 < working.length &&
      !/^(\(\d+\)|\d+\.|[a-zA-Z]\.|[o○●•\-]\s+|BAB\s+|BUKU\s+|BAGIAN\s+|Pasal\s+\d+|Ketok Palu|Disahkan|Diketahui|Hormat kami|KETUA |PRESIDEN|\[PLT-|TTD,|Mentri|Menteri|MEMUTUSKAN|Menimbang:|Mengingat:)/i.test(working[i + 1]) &&
      !/^[_─—-]{4,}$/.test(working[i + 1]) &&
      !/^\d{1,2}$/.test(working[i + 1])
    ) {
      const next = working[i + 1].trim();
      if (next.length < 45 && next === next.toUpperCase() && /[A-Z]{4,}/.test(next)) break;
      if (para.endsWith(':') && para.length < 75) break;
      i++;
      para += ' ' + next;
    }
    blocks.push({ type: 'paragraph', text: para.replace(/\s+/g, ' ').trim() });
    i++;
  }

  return { preamble, blocks };
}

function blockWeight(b) {
  const len = (b.text || '').length + (b.subtitle || '').length;
  switch (b.type) {
    case 'buku':
      return 3.4 + Math.ceil(len / 44);
    case 'bab':
      return 3.1 + Math.ceil((b.subtitle || '').length / 44);
    case 'pasal':
      return 2.0 + Math.ceil(len / 46);
    case 'signature':
      return 1.5;
    case 'item':
      return 0.65 + Math.ceil(len / 49);
    default:
      return 0.75 + Math.ceil(len / 49);
  }
}

function splitLongBlock(b, maxChars = 650) {
  if ((b.text || '').length <= maxChars) return [b];
  const sentences = b.text.match(/[^.!?]+[.!?]*\s*/g) || [b.text];
  const out = [];
  let cur = '';
  for (const s of sentences) {
    if (cur.length + s.length > maxChars && cur.length > 0) {
      out.push({ ...b, text: cur.trim() });
      cur = s;
    } else {
      cur += s;
    }
  }
  if (cur.trim()) out.push({ ...b, text: cur.trim() });
  return out;
}

function paginateBlocks(rawBlocks) {
  const blocks = rawBlocks.flatMap((b) => splitLongBlock(b, 620));
  const MAX_LINES = 20.5;
  const pages = [];
  let current = [];
  let weight = 0;

  for (let idx = 0; idx < blocks.length; idx++) {
    const b = blocks[idx];
    const w = blockWeight(b);

    // Avoid orphan BAB/BUKU/Pasal heading at bottom of page
    const isHeading = b.type === 'buku' || b.type === 'bab' || b.type === 'pasal';
    const nextW = idx + 1 < blocks.length ? Math.min(blockWeight(blocks[idx + 1]), 5) : 0;
    const needed = isHeading ? w + Math.min(nextW, 3.2) : w;

    if (current.length > 0 && weight + needed > MAX_LINES) {
      pages.push(current);
      current = [];
      weight = 0;
    }

    current.push(b);
    weight += w;
  }

  if (current.length > 0) pages.push(current);
  return pages;
}

async function run() {
  const regulations = [];

  for (const meta of SOURCE_MANIFEST) {
    const fullPath = path.join(ROOT_DIR, meta.file);
    if (!fs.existsSync(fullPath)) {
      console.warn('MISSING FILE:', meta.file);
      continue;
    }

    const extracted = meta.file.endsWith('.txt')
      ? extractPromptTxtLines(fullPath)
      : await extractPdfLines(fullPath);

    const { preamble, blocks } = parseLinesToBlocks(extracted.lines);
    const contentPages = paginateBlocks(blocks);

    // Build TOC from BAB / BUKU headings across content pages
    // Real book page layout:
    // Page 1: Sampul Depan
    // Page 2: Sampul Dalam
    // Page 3: Muka Surat Resmi
    // Page 4: Daftar Isi
    // Page 5..5+contentPages.length-1: Content pages
    // (Optional blank/note filler page if total is odd so Back Cover always sits symmetrically on final even page!)
    // Final-1: Sampul Dalam Belakang
    // Final: Sampul Belakang
    const toc = [];
    let babCount = 0;
    let pasalCount = 0;

    contentPages.forEach((pageBlocks, pIdx) => {
      const displayPageNum = 5 + pIdx;
      for (const b of pageBlocks) {
        if (b.type === 'buku') {
          toc.push({ label: b.text, page: displayPageNum, level: 0 });
        } else if (b.type === 'bab') {
          babCount++;
          const label = b.subtitle ? `${b.text} — ${b.subtitle}` : b.text;
          toc.push({ label, page: displayPageNum, level: 1 });
        } else if (b.type === 'pasal') {
          pasalCount++;
        }
      }
    });

    // If a short doc (e.g. PERPRES) has no BAB, add a single TOC entry
    if (toc.length === 0) {
      toc.push({ label: 'Isi Peraturan Resmi', page: 5, level: 1 });
    }

    // Build search corpus string for backend instant search across all articles
    const fullText = blocks.map((b) => [b.text, b.subtitle].filter(Boolean).join(' ')).join('\n');

    // Compute per-page header labels
    let runningSection = meta.shortNumber;
    const formattedContentPages = contentPages.map((pageBlocks, pIdx) => {
      const heading = pageBlocks.find((b) => b.type === 'bab' || b.type === 'buku');
      if (heading) {
        runningSection = heading.type === 'bab'
          ? (heading.subtitle ? `${heading.text} — ${heading.subtitle}` : heading.text)
          : heading.text;
      }
      return {
        pageNumber: 5 + pIdx,
        sectionTitle: runningSection.slice(0, 52),
        blocks: pageBlocks
      };
    });

    // Pad with a neat closing note page if contentPages count is odd so total book pages (4 + content + 2) is ALWAYS even
    if (formattedContentPages.length % 2 === 1) {
      formattedContentPages.push({
        pageNumber: 5 + formattedContentPages.length,
        sectionTitle: 'Catatan Arsip Resmi',
        isArchiveNote: true,
        blocks: [
          {
            type: 'paragraph',
            text: `Dokumen digital ini disusun secara utuh berdasarkan naskah resmi ${meta.number} (${meta.title}) yang berlaku di wilayah hukum Nusantara Indonesia Roblox Roleplay (NIRR).`
          }
        ]
      });
    }

    const totalBookPages = 4 + formattedContentPages.length + 2;

    regulations.push({
      slug: meta.slug,
      category: meta.category,
      domain: meta.domain,
      order: meta.order,
      number: meta.number,
      shortNumber: meta.shortNumber,
      title: meta.title,
      about: meta.about,
      enactedBy: meta.enactedBy,
      enactedDate: meta.enactedDate,
      sourceFile: meta.file,
      stats: {
        babCount,
        pasalCount,
        sourcePages: extracted.numPdfPages,
        bookPages: totalBookPages
      },
      preamble: preamble.slice(0, 6),
      toc,
      pages: formattedContentPages,
      searchText: `${meta.number} ${meta.title} ${meta.about} ${fullText}`.toLowerCase()
    });

    console.log(
      `✓ ${meta.slug.padEnd(36)} | PDF p:${String(extracted.numPdfPages).padStart(2)} | BAB:${String(babCount).padStart(2)} | Pasal:${String(pasalCount).padStart(2)} | BookPages:${totalBookPages}`
    );
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    totalRegulations: regulations.length,
    categories: CATEGORIES,
    regulations
  };
  const jsonText = JSON.stringify(payload, null, 2);

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, jsonText, 'utf8');
  fs.writeFileSync(
    path.resolve(ROOT_DIR, 'backend/data/regulations.js'),
    `// Auto-generated from 28 PDFs + prompt.txt (bundled cleanly for Node ESM & Netlify Functions)\nexport default ${jsonText};\n`,
    'utf8'
  );

  console.log(`\nDone! Extracted ${regulations.length} regulations to ${OUTPUT_PATH} & regulations.js`);
}

run().catch((err) => {
  console.error('Extraction failed:', err);
  process.exit(1);
});
