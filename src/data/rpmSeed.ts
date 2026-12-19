import { CpItem, AtpItem, RpmDocument } from '../types';

export const GRADUATE_DIMENSIONS = [
  'Keimanan & Ketakwaan',
  'Kewargaan',
  'Penalaran Kritis',
  'Kreativitas',
  'Kolaborasi',
  'Kemandirian',
  'Kesehatan',
  'Komunikasi',
] as const;

export const LEARNING_MODELS = [
  'Problem-Based Learning (PBL)',
  'Project-Based Learning (PjBL)',
  'Discovery Learning',
  'Inquiry Learning',
  'Cooperative Learning',
] as const;

export const PHASE_OPTIONS = [
  'Fase E (Kelas X)',
  'Fase F (Kelas XI)',
  'Fase F (Kelas XII)',
] as const;

export const SEED_CPS: CpItem[] = [
  {
    id: 'cp-01',
    code: 'CP-MTK-E1',
    phase: 'Fase E (Kelas X)',
    subject: 'Matematika',
    element: 'Aljabar dan Fungsi',
    description:
      'Di akhir fase E, peserta didik dapat menyelesaikan masalah yang berkaitan dengan sistem persamaan linear tiga variabel dan sistem pertidaksamaan linear dua variabel, serta menyelesaikan masalah kontekstual menggunakan persamaan dan fungsi kuadrat termasuk analisis akar, titik puncak, dan sumbu simetri.',
    updatedAt: '2026-12-10T09:00:00',
  },
  {
    id: 'cp-02',
    code: 'CP-MTK-F1',
    phase: 'Fase F (Kelas XI)',
    subject: 'Matematika',
    element: 'Aljabar dan Matriks',
    description:
      'Di akhir fase F, peserta didik dapat menyatakan data dalam bentuk matriks, menentukan determinan dan invers matriks ordo 2×2 dan 3×3, serta menerapkannya untuk memodelkan dan menyelesaikan masalah sistem persamaan linear dalam konteks nyata dan transformasi geometri.',
    updatedAt: '2026-12-11T10:30:00',
  },
  {
    id: 'cp-03',
    code: 'CP-MTK-F2',
    phase: 'Fase F (Kelas XII)',
    subject: 'Matematika',
    element: 'Analisis Data & Kalkulus',
    description:
      'Di akhir fase F+, peserta didik dapat memahami konsep laju perubahan sesaat sebagai turunan fungsi aljabar dan trigonometri, menentukan nilai maksimum/minimum fungsi, serta menerapkan integral tak tentu dan tentu untuk menyelesaikan permasalahan optimasi, gerak, dan luas daerah.',
    updatedAt: '2026-12-14T13:15:00',
  },
];

export const SEED_ATPS: AtpItem[] = [
  {
    id: 'atp-01',
    cpId: 'cp-01',
    code: 'ATP-X.1',
    className: 'X IPA 1',
    objective:
      'Mengidentifikasi unsur-unsur fungsi kuadrat (koefisien, titik potong, sumbu simetri, titik puncak) dari tabel data dan grafik lintasan benda.',
    indicator:
      'Siswa mampu menentukan titik puncak dan sumbu simetri dari minimal 3 persamaan kuadrat kontekstual secara tepat.',
    durationJP: '2 JP (90 menit)',
  },
  {
    id: 'atp-02',
    cpId: 'cp-01',
    code: 'ATP-X.2',
    className: 'X IPA 1',
    objective:
      'Memodelkan permasalahan nyata seperti lintasan bola, tinggi maksimum air mancur, atau optimasi keuntungan usaha ke dalam bentuk persamaan kuadrat.',
    indicator:
      'Siswa menyajikan model matematika yang benar beserta interpretasi solusi yang logis dalam diskusi kelompok.',
    durationJP: '2 JP (90 menit)',
  },
  {
    id: 'atp-03',
    cpId: 'cp-02',
    code: 'ATP-XI.1',
    className: 'XI IPA 2',
    objective:
      'Menghitung determinan dan invers matriks ordo 2×2 dan menganalisis syarat matriks memiliki invers (non-singular).',
    indicator:
      'Siswa menyelesaikan operasi determinan dan invers dengan langkah sistematis tanpa kesalahan tanda.',
    durationJP: '2 JP (90 menit)',
  },
  {
    id: 'atp-04',
    cpId: 'cp-02',
    code: 'ATP-XI.2',
    className: 'XI IPA 2',
    objective:
      'Menerapkan invers matriks untuk menyelesaikan sistem persamaan linear dua variabel dalam studi kasus alokasi anggaran atau campuran produksi.',
    indicator:
      'Siswa menerjemahkan soal cerita menjadi AX = B dan memverifikasi hasil dengan substitusi balik.',
    durationJP: '2 JP (90 menit)',
  },
  {
    id: 'atp-05',
    cpId: 'cp-03',
    code: 'ATP-XII.1',
    className: 'XII IPA 1',
    objective:
      'Menggunakan turunan pertama dan uji turunan kedua untuk menentukan interval naik-turun serta titik stasioner fungsi aljabar.',
    indicator:
      'Siswa dapat membuat sketsa kurva dan menentukan titik balik maksimum/minimum secara akurat.',
    durationJP: '2 JP (90 menit)',
  },
  {
    id: 'atp-06',
    cpId: 'cp-03',
    code: 'ATP-XII.2',
    className: 'XII IPA 1',
    objective:
      'Menyelesaikan masalah optimasi nyata (luas maksimum lahan, biaya minimum kemasan produk) menggunakan aplikasi turunan.',
    indicator:
      'Siswa merumuskan fungsi objektif satu variabel dan menyajikan solusi optimasi beserta kesimpulan ekonomisnya.',
    durationJP: '2 JP (90 menit)',
  },
];

export const SEED_RPMS: RpmDocument[] = [
  {
    id: 'rpm-01',
    title: 'RPM Optimasi Lintasan & Keuntungan dengan Fungsi Kuadrat',
    status: 'Siap Cetak',
    createdAt: '2026-12-17T10:15:00',
    updatedAt: '2026-12-18T14:30:00',
    source: 'ai',
    input: {
      teacherName: 'Budi Santoso, S.Pd.',
      teacherNip: '19870412 201402 1 003',
      school: 'SMA Negeri 1 Nusantara',
      subject: 'Matematika',
      semester: 'Semester Ganjil 2026/2027',
      title: 'RPM Optimasi Lintasan & Keuntungan dengan Fungsi Kuadrat',
      topic: 'Aplikasi Fungsi Kuadrat: Titik Puncak & Masalah Optimasi',
      className: 'X IPA 1',
      phase: 'Fase E (Kelas X)',
      durationJP: '2 JP (90 menit)',
      meetingCount: 1,
      lessonDate: '2026-12-19',
      cpId: 'cp-01',
      cpCode: 'CP-MTK-E1',
      cpElement: 'Aljabar dan Fungsi',
      cpDescription: SEED_CPS[0].description,
      atpIds: ['atp-01', 'atp-02'],
      atpSnapshots: [
        {
          code: 'ATP-X.1',
          objective: SEED_ATPS[0].objective,
          indicator: SEED_ATPS[0].indicator,
        },
        {
          code: 'ATP-X.2',
          objective: SEED_ATPS[1].objective,
          indicator: SEED_ATPS[1].indicator,
        },
      ],
      model: 'Problem-Based Learning (PBL)',
      graduateDimensions: ['Penalaran Kritis', 'Kolaborasi', 'Kreativitas', 'Komunikasi'],
      studentCharacteristics:
        'Sebagian besar siswa X IPA 1 aktif berdiskusi kelompok dan akrab dengan visualisasi grafis, namun 3–4 siswa masih membutuhkan panduan bertahap dalam mengubah soal cerita menjadi model aljabar.',
      facilities: 'Proyektor LCD, papan tulis, gawai siswa dengan akses GeoGebra, LKPD cetak.',
      partnership: 'Diskusi tim lintas kemampuan dan observasi studi kasus kantin/koperasi sekolah.',
      digitalIntegration: 'Eksplorasi grafik fungsi kuadrat secara dinamis menggunakan GeoGebra.',
      differentiationNotes:
        'Kelompok pemula diberi kartu petunjuk variabel dan rumus sumbu simetri; kelompok mahir diberikan tantangan variasi kendala biaya produksi.',
      extraNotes: 'Fokuskan pertanyaan refleksi pada makna praktis titik puncak dalam kehidupan sehari-hari.',
    },
    content: {
      studentReadinessHtml:
        '<p>Peserta didik kelas <strong>X IPA 1</strong> telah mengenal bentuk umum persamaan kuadrat serta cara memfaktorkan bentuk sederhana. Dari hasil asesmen diagnostik awal, sekitar 75% siswa mampu menghitung substitusi nilai fungsi dengan baik, sementara 25% lainnya masih memerlukan pendampingan visual untuk menghubungkan koefisien <em>a, b, c</em> terhadap bentuk parabola.</p><ul><li><strong>Gaya Belajar Visual:</strong> Tertarik mengamati kurva lintasan basket dan perubahan grafik interaktif di layar.</li><li><strong>Kebutuhan Scaffolding:</strong> Menulis model variabel dari kalimat soal cerita sebelum menghitung titik optimum.</li></ul>',
      materialContextHtml:
        '<p>Materi <strong>Aplikasi Fungsi Kuadrat</strong> menjembatani pemahaman aljabar abstrak menuju pengambilan keputusan nyata. Dalam kehidupan siswa SMA Negeri 1 Nusantara, konsep titik puncak dan nilai optimum hadir pada lintasan tembakan bola basket, ketinggian maksimum air mancur taman sekolah, hingga penentuan harga jual produk bazar agar keuntungan maksimal.</p>',
      crossDisciplineHtml:
        '<ul><li><strong>Fisika (Kinematika):</strong> Menghubungkan grafik parabola dengan gerak peluru dan ketinggian maksimum benda.</li><li><strong>Ekonomi / Kewirausahaan:</strong> Menganalisis fungsi pendapatan dan keuntungan maksimum pada simulasi usaha pelajar.</li><li><strong>Informatika:</strong> Menggunakan perangkat lunak grafik dinamis untuk menguji hipotesis parameter fungsi.</li></ul>',
      learningDesignSummaryHtml:
        '<p>Pembelajaran dirancang dengan model <strong>Problem-Based Learning (PBL)</strong> berbasis prinsip <em>Berkesadaran, Bermakna, dan Menggembirakan</em>. Guru berperan sebagai fasilitator yang mendorong siswa menalar hubungan representasi tabel, grafik, dan aljabar secara kolaboratif sebelum mempresentasikan solusi optimasi.</p>',
      understandingHtml:
        '<h4>1. Orientasi Masalah Kontekstual (Berkesadaran)</h4><p>Guru menampilkan video singkat/ilustrasi lemparan bola basket dan brosur simulasi harga paket snack koperasi sekolah. Pertanyaan pemantik diajukan:</p><blockquote>&ldquo;Jika koperasi sekolah menaikkan harga terlalu tinggi, apakah keuntungan selalu ikut naik? Bagaimana kita tahu titik harga paling pas?&rdquo;</blockquote><ul><li>Siswa mencatat dugaan awal di buku catatan masing-masing selama 3 menit (<em>think-time</em>).</li><li>Guru mengaitkan dugaan intuitif tersebut dengan bentuk kurva parabola yang memiliki satu titik maksimum.</li></ul>',
      applyingHtml:
        '<h4>2. Investigasi Kelompok &amp; Pemodelan (Bermakna &amp; Menggembirakan)</h4><p>Siswa dibagi menjadi 4–5 kelompok heterogen dan menerima <strong>LKPD Optimasi</strong> dengan dua skenario pilihan (lintasan bola atau keuntungan koperasi).</p><ol><li>Kelompok mengidentifikasi variabel bebas (<em>x</em>) dan fungsi tujuan (<em>f(x)</em>) dari informasi kasus.</li><li>Siswa membandingkan hasil perhitungan aljabar sumbu simetri <code>x = -b/(2a)</code> dengan simulasi grafik <strong>GeoGebra</strong> pada gawai kelompok.</li><li>Setiap kelompok menyiapkan ringkasan argumen di papan tulis/kertas plano dan melakukan presentasi singkat 2 menit yang ditanggapi kelompok lain.</li></ol>',
      reflectingHtml:
        '<h4>3. Refleksi Terbimbing &amp; Umpan Balik</h4><p>Pada akhir sesi inti, siswa menuliskan refleksi singkat 3 kalimat menggunakan pola <em>Saya Paham – Masih Bingung – Rencana Tindak Lanjut</em>:</p><ul><li>Konsep mana dari titik puncak yang paling terasa manfaatnya di kehidupan sehari-hari?</li><li>Kesalahan tanda negatif atau pemodelan apa yang berhasil kelompok Anda perbaiki hari ini?</li></ul><p>Guru memberikan penguatan langsung atas miskonsepsi umum dan menginformasikan rencana tindak lanjut remedial/pengayaan.</p>',
      differentiationHtml:
        '<ul><li><strong>Diferensiasi Konten:</strong> Kelompok butuh dukungan memperoleh kasus angka bulat dengan tabel bantu siap isi; kelompok mahir menangani kasus fungsi dengan parameter pecahan dan batasan domain.</li><li><strong>Diferensiasi Proses:</strong> Guru berkeliling memberikan pertanyaan penuntun berjenjang untuk siswa yang kesulitan mendefinisikan variabel.</li><li><strong>Diferensiasi Produk:</strong> Kelompok dapat menyajikan hasil solusi dalam bentuk poster sketsa grafik, slide ringkas, atau demonstrasi langsung di GeoGebra.</li></ul>',
      worksheetHtml:
        '<h4>LKPD Ringkas: Menentukan Keuntungan Maksimum Bazar Kelas X IPA 1</h4><p><strong>Kasus Kontekstual:</strong> Panitia bazar kelas X IPA 1 menjual minuman dingin dengan biaya modal Rp6.000/cup. Pada harga Rp10.000/cup terjual 80 cup. Survei menunjukkan setiap kenaikan harga Rp1.000 menurunkan jumlah pembeli sebanyak 10 cup.</p><ol><li><strong>Langkah 1 (Modelkan):</strong> Misalkan <em>x</em> adalah banyaknya kenaikan harga sebesar Rp1.000. Tuliskan ekspresi harga jual per cup, jumlah cup terjual, dan fungsi keuntungan total <em>U(x)</em>.</li><li><strong>Langkah 2 (Hitung &amp; Verifikasi):</strong> Tentukan nilai <em>x</em> yang menghasilkan keuntungan maksimum menggunakan sumbu simetri, lalu periksa titik puncaknya di grafik GeoGebra.</li><li><strong>Langkah 3 (Simpulkan):</strong> Berapa harga jual terbaik agar keuntungan bazar optimal dan berapa total keuntungannya?</li></ol>',
      stepsTable: [
        {
          stage: 'Pendahuluan',
          duration: '15 menit',
          principle: 'Berkesadaran',
          teacherActivity:
            'Membuka kelas dengan salam, mengecek kesiapan belajar, mengaitkan materi prasyarat, serta mengajukan pertanyaan pemantik tentang keuntungan koperasi sekolah.',
          studentActivity:
            'Merespons pertanyaan pemantik, menuliskan dugaan awal secara mandiri, dan menyimak tujuan pembelajaran serta alur kerja kelompok.',
        },
        {
          stage: 'Inti — Memahami',
          duration: '15 menit',
          principle: 'Bermakna',
          teacherActivity:
            'Memandu pengamatan tabel nilai dan kurva parabola di proyektor, menegaskan arti koefisien a, b, c terhadap keterbukaan grafik dan titik puncak.',
          studentActivity:
            'Mengamati perubahan grafik saat koefisien digeser, mencatat pola titik potong dan posisi titik puncak secara konseptual.',
        },
        {
          stage: 'Inti — Mengaplikasi',
          duration: '35 menit',
          principle: 'Bermakna & Menggembirakan',
          teacherActivity:
            'Membagikan LKPD kontekstual berdiferensiasi, memfasilitasi kerja kelompok, berkeliling memberikan scaffolding, dan memandu sesi presentasi singkat.',
          studentActivity:
            'Berdiskusi memodelkan kasus bazar/lintasan bola ke persamaan kuadrat, memverifikasi hasil di GeoGebra, dan mempresentasikan kesimpulan tim.',
        },
        {
          stage: 'Inti — Merefleksi',
          duration: '15 menit',
          principle: 'Berkesadaran',
          teacherActivity:
            'Memfasilitasi tanya jawab kritis, mengonfirmasi miskonsepsi tanda negatif pada sumbu simetri, dan meminta siswa mengisi kartu refleksi.',
          studentActivity:
            'Membandingkan strategi antarkelompok, memperbaiki catatan penyelesaian, serta menuliskan refleksi pemahaman pribadi.',
        },
        {
          stage: 'Penutup',
          duration: '10 menit',
          principle: 'Berkesadaran',
          teacherActivity:
            'Menyimpulkan poin inti bersama kelas, memberikan kuis keluar 2 soal singkat, menyampaikan agenda pengayaan, dan menutup dengan doa.',
          studentActivity:
            'Mengerjakan kuis keluar secara mandiri, menyimak umpan balik guru, dan mencatat tindak lanjut pertemuan berikutnya.',
        },
      ],
      assessmentTable: [
        {
          assessmentType: 'Asesmen Awal (Diagnostik)',
          technique: 'Kuis lisan & 2 soal singkat prasyarat',
          indicator: 'Mengidentifikasi koefisien a, b, c dan substitusi nilai sederhana.',
          proficient: 'Menjawab tepat kedua soal serta menjelaskan arti tanda negatif koefisien a.',
          developing: 'Menjawab tepat 1–2 soal namun masih ragu menentukan tanda koefisien.',
          needsGuidance: 'Memerlukan contoh langsung untuk mengenali koefisien dan substitusi.',
        },
        {
          assessmentType: 'Asesmen Formatif (Proses)',
          technique: 'Observasi diskusi LKPD & presentasi kelompok',
          indicator: 'Memodelkan masalah nyata menjadi fungsi kuadrat dan menentukan titik puncak.',
          proficient: 'Model akurat, perhitungan tepat, verifikasi GeoGebra sesuai, dan komunikasi jelas.',
          developing: 'Model benar namun terdapat sedikit kekeliruan hitung yang diperbaiki saat diskusi.',
          needsGuidance: 'Kesulitan membentuk model variabel tanpa bimbingan langkah demi langkah.',
        },
        {
          assessmentType: 'Asesmen Sumatif (Akhir)',
          technique: 'Kuis keluar tertulis (2 soal kontekstual)',
          indicator: 'Menentukan nilai maksimum/minimum dan menafsirkan solusi nyata.',
          proficient: 'Langkah sistematis, hasil akhir benar, dan menyertakan kalimat kesimpulan kontekstual.',
          developing: 'Langkah dan hasil hitung benar, namun kesimpulan praktis kurang lengkap.',
          needsGuidance: 'Belum mencapai nilai optimum tepat; dijadwalkan pendampingan remedial.',
        },
      ],
      resourcesTable: [
        {
          category: 'Buku & Modul Utama',
          title: 'Buku Paket Matematika SMA/MA Kelas X (Kurikulum Merdeka)',
          usage: 'Rujukan konsep dasar fungsi kuadrat, contoh grafik, dan latihan pengayaan.',
          notes: 'Bab 5: Persamaan dan Fungsi Kuadrat',
        },
        {
          category: 'Media Digital',
          title: 'GeoGebra Graphing Calculator (web/mobile)',
          usage: 'Visualisasi dinamis pergeseran titik puncak saat parameter a, b, c diubah.',
          notes: 'Dapat digunakan berkelompok pada 1 gawai per tim',
        },
        {
          category: 'Lembar Kerja',
          title: 'LKPD Optimasi Bazar & Lintasan Bola (2 tingkat kesulitan)',
          usage: 'Panduan investigasi kolaboratif yang disesuaikan dengan kesiapan siswa.',
          notes: 'Disiapkan dalam format cetak oleh guru',
        },
        {
          category: 'Sumber Kontekstual',
          title: 'Data harga & minat pembeli kantin/koperasi SMA Negeri 1 Nusantara',
          usage: 'Menghadirkan konteks autentik dekat dengan pengalaman siswa sehari-hari.',
          notes: 'Hasil survei mini kelas X IPA 1',
        },
      ],
    },
    revisions: [
      {
        id: 'rev-01',
        version: 1,
        label: 'Draf awal hasil AI',
        savedAt: '2026-12-17T10:15:00',
        content: null as unknown as RpmDocument['content'],
      },
    ],
  },
  {
    id: 'rpm-02',
    title: 'RPM Lengkap: Aplikasi Turunan, Optimasi & Integral (Dokumen Panjang Multi-Tabel)',
    status: 'Siap Cetak',
    createdAt: '2026-12-18T08:00:00',
    updatedAt: '2026-12-19T07:20:00',
    source: 'ai',
    input: {
      teacherName: 'Budi Santoso, S.Pd.',
      teacherNip: '19870412 201402 1 003',
      school: 'SMA Negeri 1 Nusantara',
      subject: 'Matematika Peminatan',
      semester: 'Semester Ganjil 2026/2027',
      title: 'RPM Lengkap: Aplikasi Turunan, Optimasi & Integral (Dokumen Panjang Multi-Tabel)',
      topic: 'Optimasi Fungsi Aljabar & Pendekatan Luas Daerah dengan Integral Tentu',
      className: 'XII IPA 1',
      phase: 'Fase F (Kelas XII)',
      durationJP: '4 JP (180 menit)',
      meetingCount: 2,
      lessonDate: '2026-12-19',
      cpId: 'cp-03',
      cpCode: 'CP-MTK-F2',
      cpElement: 'Analisis Data & Kalkulus',
      cpDescription: SEED_CPS[2].description,
      atpIds: ['atp-05', 'atp-06'],
      atpSnapshots: [
        {
          code: 'ATP-XII.1',
          objective: SEED_ATPS[4].objective,
          indicator: SEED_ATPS[4].indicator,
        },
        {
          code: 'ATP-XII.2',
          objective: SEED_ATPS[5].objective,
          indicator: SEED_ATPS[5].indicator,
        },
      ],
      model: 'Project-Based Learning (PjBL)',
      graduateDimensions: ['Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Komunikasi'],
      studentCharacteristics:
        'Siswa kelas XII IPA 1 memiliki kesiapan analitis yang baik untuk persiapan UTBK dan kuliah sains/teknik. Sebagian siswa unggul pada manipulasi aljabar cepat, sementara beberapa lainnya perlu penguatan dalam menafsirkan satuan fisis dan memodelkan kendala geometri kemasan.',
      facilities: 'Proyektor LCD, GeoGebra 3D/Classic, jangka sorong/penggaris, kertas karton kemasan, LKPD proyek cetak.',
      partnership: 'Kolaborasi antar tim desain kemasan dan konsultasi mini bersama guru Fisika & Ekonomi.',
      digitalIntegration: 'GeoGebra Graphing, lembar kerja kolaboratif, dan simulasi Riemann Sum interaktif.',
      differentiationNotes:
        'Tingkat dasar mengerjakan desain kotak persegi terbuka; tingkat lanjut mengeksplorasi tabung tertutup dan estimasi luas kurva tak beraturan.',
      extraNotes: 'Dokumen contoh 2 pertemuan lengkap untuk pengujian ekspor PDF/DOCX multi-halaman dengan banyak baris tabel.',
    },
    content: {
      studentReadinessHtml:
        '<p>Peserta didik kelas <strong>XII IPA 1</strong> telah menuntaskan materi limit fungsi dan aturan dasar turunan (aturan pangkat, perkalian, pembagian, dan rantai). Hasil kuis diagnostik minggu lalu menunjukkan 82% siswa mahir menghitung turunan pertama, namun baru 58% yang konsisten menentukan domain fisis serta melakukan uji turunan kedua untuk membedakan titik maksimum dan minimum.</p><ul><li><strong>Kelompok Siap Mandiri (12 siswa):</strong> Mampu membentuk fungsi objektif dari masalah geometri secara mandiri dan siap diberi tantangan kendala tambahan.</li><li><strong>Kelompok Penguatan Menengah (10 siswa):</strong> Memerlukan bantuan sketsa diagram untuk melihat hubungan variabel panjang, lebar, dan tinggi.</li><li><strong>Kelompok Pendampingan Intensif (2 siswa):</strong> Perlu bimbingan langsung menggunakan kartu langkah <em>Identifikasi → Model → Turunkan → Uji → Simpulkan</em>.</li></ul>',
      materialContextHtml:
        '<p>Konsep <strong>Optimasi dan Integral Tentu</strong> merupakan fondasi utama pengambilan keputusan berbasis data di industri manufaktur, teknik sipil, farmasi, dan bisnis digital. Pada proyek kelas ini, peserta didik bertindak sebagai konsultan desain kemasan RAMAH LINGKUNGAN yang merancang wadah dengan volume tetap namun memerlukan luas permukaan karton seminimal mungkin, lalu menghitung perkiraan luas label melengkung menggunakan pendekatan integral tentu.</p>',
      crossDisciplineHtml:
        '<ul><li><strong>Fisika:</strong> Memahami hubungan posisi, kecepatan, dan percepatan sebagai turunan serta perpindahan sebagai integral tentu terhadap waktu.</li><li><strong>Ekonomi &amp; Kewirausahaan:</strong> Menghitung biaya produksi marjinal, laba maksimum, dan efisiensi bahan baku kemasan produk lokal.</li><li><strong>Seni Rupa / Prakarya:</strong> Merancang prototipe fisik kemasan dari karton berdasarkan ukuran optimum hasil perhitungan matematis.</li><li><strong>Informatika:</strong> Menggunakan grafik dinamis untuk memvalidasi titik stasioner dan membandingkan jumlah Riemann terhadap integral eksak.</li></ul>',
      learningDesignSummaryHtml:
        '<p>Rancangan ini mencakup <strong>2 pertemuan (4 JP / 180 menit)</strong> dengan model <em>Project-Based Learning (PjBL)</em> yang memadukan tiga prinsip Pembelajaran Mendalam: <strong>Berkesadaran</strong> (memahami alasan efisiensi bahan bagi lingkungan), <strong>Bermakna</strong> (menghubungkan kalkulus dengan kemasan produk nyata), dan <strong>Menggembirakan</strong> (pameran mini prototipe kemasan terbaik antar kelompok).</p>',
      understandingHtml:
        '<h4>Pertemuan 1 — Menggali Masalah Efisiensi Kemasan (Berkesadaran)</h4><p>Guru membawa 3 contoh kotak minuman/snack dengan bentuk berbeda yang dijual di kantin sekolah, lalu mengajukan pertanyaan pemantik:</p><blockquote>&ldquo;Jika pabrik memproduksi 100.000 kotak setiap bulan dengan isi volume yang sama persis, mengapa pemilihan proporsi panjang, lebar, dan tinggi menentukan jutaan rupiah biaya karton dan jumlah limbah?&rdquo;</blockquote><ul><li>Siswa membandingkan perkiraan luas permukaan ketiga kemasan menggunakan penggaris.</li><li>Guru menegaskan peran turunan pertama <code>f\'(x) = 0</code> sebagai penanda titik stasioner dan uji turunan kedua untuk memastikan nilai minimum global.</li></ul>',
      applyingHtml:
        '<h4>Pertemuan 1 &amp; 2 — Proyek Desain Kemasan &amp; Validasi Integral (Bermakna &amp; Menggembirakan)</h4><ol><li><strong>Perumusan Model:</strong> Setiap tim memilih satu skenario (kotak kado tanpa tutup, wadah kue persegi panjang, atau botol label lengkung).</li><li><strong>Perhitungan Kalkulus:</strong> Siswa menyusun kendala volume, mengekspresikan fungsi luas permukaan dalam satu variabel, menurunkan fungsi, dan menentukan ukuran optimum.</li><li><strong>Validasi Digital:</strong> Titik minimum diuji melalui grafik GeoGebra dengan menggeser slider dimensi dan membandingkan galat hasil manual vs grafik.</li><li><strong>Ekstensi Luas Label:</strong> Tim merancang label depan berbentuk kurva parabola dan menghitung luas area cetak menggunakan partisi Riemann dan integral tentu.</li><li><strong>Pameran Mini (Gallery Walk):</strong> Setiap kelompok mempresentasikan prototipe karton serta rekomendasi penghematan bahan dalam 3 menit.</li></ol>',
      reflectingHtml:
        '<h4>Refleksi Akhir Proyek &amp; Umpan Balik Teman Sebaya</h4><p>Setiap peserta didik mengisi lembar refleksi pribadi yang menjawab tiga pertanyaan utama:</p><ul><li>Bagaimana konsep turunan dan integral mengubah cara Anda memandang perhitungan matematika di dunia kerja nyata?</li><li>Bagian mana dari kerja sama tim Anda yang paling membantu mencegah kesalahan pemodelan?</li><li>Jika diberi waktu tambahan, perbaikan apa yang akan Anda lakukan terhadap desain kemasan dan akurasi perhitungan?</li></ul>',
      differentiationHtml:
        '<ul><li><strong>Diferensiasi Konten:</strong> Kelompok dasar menganalisis wadah alas persegi terbuka (1 variabel jelas); kelompok lanjut menganalisis tabung tertutup atau desain label dengan dua kurva berpotongan.</li><li><strong>Diferensiasi Proses:</strong> Guru menyediakan <em>check-point</em> wajib setiap 20 menit agar miskonsepsi domain negatif segera diluruskan.</li><li><strong>Diferensiasi Produk:</strong> Tim dapat menyerahkan laporan berupa dokumen teknis terstruktur, poster infografis ukuran penuh, atau simulasi interaktif GeoGebra lengkap dengan prototipe karton.</li></ul>',
      worksheetHtml:
        '<h4>LKPD Proyek: Desain Kemasan Hemat Bahan &amp; Label Kurva</h4><p><strong>Tantangan Utama:</strong> Koperasi siswa akan meluncurkan paket makanan kering bervolume tepat <strong>500 cm³</strong> dengan alas berbentuk persegi tanpa tutup atas (sebelum dipasang segel plastik). Karton yang tersedia memiliki harga Rp25 per cm².</p><ol><li><strong>Pemodelan:</strong> Nyatakan tinggi <em>h</em> dalam panjang sisi alas <em>x</em>, lalu buktikan bahwa fungsi luas karton adalah <code>L(x) = x² + 2000/x</code>.</li><li><strong>Optimasi:</strong> Tentukan panjang sisi alas <em>x</em> dan tinggi <em>h</em> agar biaya karton seminimal mungkin. Buktikan titik tersebut benar-benar minimum menggunakan uji turunan kedua.</li><li><strong>Integrasi Label:</strong> Jika label dekoratif di sisi depan dibatasi oleh kurva <code>y = 4 - 0,25x²</code> dan sumbu-x pada interval [-4, 4] (skala cm), hitung luas area stiker dengan integral tentu.</li><li><strong>Rekomendasi Bisnis:</strong> Berapa selisih biaya jika dibandingkan ukuran tebakan awal (<em>x = 5 cm</em> vs ukuran optimum) untuk produksi 1.000 kotak?</li></ol>',
      stepsTable: [
        {
          stage: 'P1 · Pendahuluan',
          duration: '15 menit',
          principle: 'Berkesadaran',
          teacherActivity: 'Membuka kelas, berdoa, mengecek kehadiran, memaparkan 3 kotak kemasan nyata dari kantin sekolah dan mengajukan pertanyaan pemantik biaya produksi & limbah.',
          studentActivity: 'Mengamati kemasan nyata, mengemukakan dugaan ukuran paling hemat, dan mencatat tujuan proyek dua pertemuan.',
        },
        {
          stage: 'P1 · Asesmen Awal',
          duration: '10 menit',
          principle: 'Berkesadaran',
          teacherActivity: 'Memberikan 2 soal singkat aturan turunan dan penentuan domain fisis positif untuk memetakan kesiapan kelompok.',
          studentActivity: 'Menyelesaikan soal diagnostik secara mandiri dan mendiskusikan jawaban cepat bersama teman sebangku.',
        },
        {
          stage: 'P1 · Inti Memahami',
          duration: '20 menit',
          principle: 'Bermakna',
          teacherActivity: 'Mendemonstrasikan alur 5 langkah optimasi (kendala, fungsi tujuan, turunan pertama, uji turunan kedua, interpretasi) melalui proyektor dan GeoGebra.',
          studentActivity: 'Mencatat struktur pemodelan, mengajukan pertanyaan klarifikasi, dan mengidentifikasi alasan mengapa nilai x negatif tidak valid.',
        },
        {
          stage: 'P1 · Inti Mengaplikasi (Model)',
          duration: '30 menit',
          principle: 'Bermakna',
          teacherActivity: 'Membagi kelompok heterogen, membagikan LKPD proyek dan menyediakan kartu panduan bertahap bagi kelompok yang memerlukan scaffolding.',
          studentActivity: 'Merumuskan kendala volume, menurunkan fungsi luas permukaan satu variabel, dan menemukan nilai stasioner sementara.',
        },
        {
          stage: 'P1 · Check-point & Refleksi',
          duration: '15 menit',
          principle: 'Berkesadaran',
          teacherActivity: 'Memeriksa progres tiap tim, meluruskan miskonsepsi satuan cm/cm², dan memberi arahan persiapan karton untuk pertemuan 2.',
          studentActivity: 'Menyempurnakan catatan perhitungan awal, membagi tugas pembuatan prototipe, dan mengisi jurnal progres singkat.',
        },
        {
          stage: 'P2 · Pembukaan & Review',
          duration: '10 menit',
          principle: 'Berkesadaran',
          teacherActivity: 'Meninjau kembali hasil pertemuan pertama serta menjelaskan kriteria rubrik penilaian prototipe dan presentasi Gallery Walk.',
          studentActivity: 'Menyiapkan lembar perhitungan, gawai GeoGebra, dan bahan karton di meja masing-masing kelompok.',
        },
        {
          stage: 'P2 · Inti Mengaplikasi (Validasi)',
          duration: '25 menit',
          principle: 'Bermakna & Menggembirakan',
          teacherActivity: 'Membimbing verifikasi kurva fungsi biaya di GeoGebra serta memandu penghitungan luas label menggunakan integral tentu.',
          studentActivity: 'Memvalidasi titik minimum secara digital, menghitung integral tentu batas label, dan membandingkan hasil manual dengan grafik.',
        },
        {
          stage: 'P2 · Pembuatan Prototipe',
          duration: '20 menit',
          principle: 'Menggembirakan',
          teacherActivity: 'Berkeliling memastikan akurasi pengukuran dimensi karton dan mengapresiasi kreativitas efisiensi desain.',
          studentActivity: 'Memotong dan merangkai prototipe kotak karton sesuai ukuran optimum serta menempelkan sketsa label.',
        },
        {
          stage: 'P2 · Presentasi & Gallery Walk',
          duration: '20 menit',
          principle: 'Bermakna & Menggembirakan',
          teacherActivity: 'Memfasilitasi presentasi silang antar kelompok dan mencatat skor observasi kolaborasi serta penalaran kritis.',
          studentActivity: 'Mempresentasikan penghematan biaya untuk 1.000 kotak, mengunjungi stand tim lain, dan menulis catatan apresiasi.',
        },
        {
          stage: 'P2 · Refleksi & Penutup',
          duration: '15 menit',
          principle: 'Berkesadaran',
          teacherActivity: 'Menyimpulkan keterkaitan optimasi dan integral tentu, mengumpulkan refleksi pribadi, dan mengumumkan rencana pengayaan UTBK.',
          studentActivity: 'Menulis refleksi tiga poin, mengumpulkan laporan proyek kelompok, dan menyimak umpan balik akhir guru.',
        },
      ],
      assessmentTable: [
        {
          assessmentType: 'Diagnostik Awal',
          technique: 'Tes singkat 2 soal aturan turunan',
          indicator: 'Menurunkan fungsi aljabar dan mengenali domain positif.',
          proficient: 'Tepat 100% dalam 5 menit dan mampu menjelaskan syarat x > 0.',
          developing: 'Benar pada turunan tetapi lupa menulis batasan domain fisis.',
          needsGuidance: 'Terdapat kekeliruan aturan pangkat; perlu bimbingan singkat.',
        },
        {
          assessmentType: 'Formatif — Pemodelan',
          technique: 'Lembar cek-point LKPD P1',
          indicator: 'Mengubah kendala volume menjadi fungsi luas satu variabel.',
          proficient: 'Persamaan kendala dan fungsi tujuan tepat tanpa kesalahan aljabar.',
          developing: 'Struktur model benar namun perlu koreksi minor pada tanda pecahan.',
          needsGuidance: 'Belum mampu mengekspresikan variabel tinggi ke dalam panjang alas.',
        },
        {
          assessmentType: 'Formatif — Uji Turunan',
          technique: 'Observasi perhitungan kelompok',
          indicator: 'Melakukan uji turunan kedua untuk memastikan nilai minimum.',
          proficient: 'Menghitung f\'(x)=0 dan f\'\'(x)>0 secara runtut dan tepat.',
          developing: 'Menemukan nilai x tepat tetapi belum menuliskan alasan uji minimum.',
          needsGuidance: 'Berhenti pada nilai stasioner tanpa memverifikasi jenis ekstrem.',
        },
        {
          assessmentType: 'Formatif — Integral Label',
          technique: 'Verifikasi lembar kerja & GeoGebra',
          indicator: 'Menghitung luas daerah terbatas kurva dengan integral tentu.',
          proficient: 'Batas integrasi tepat, antiturunan akurat, dan selaras dengan grafik.',
          developing: 'Konsep benar namun terdapat kesalahan substitusi batas bawah.',
          needsGuidance: 'Memerlukan panduan menentukan batas potong kurva pada sumbu-x.',
        },
        {
          assessmentType: 'Penilaian Produk',
          technique: 'Rubrik prototipe kemasan karton',
          indicator: 'Kesesuaian ukuran fisik prototipe dengan hasil hitungan optimum.',
          proficient: 'Selisih ukuran ≤ 2 mm, konstruksi rapi, dan menampilkan estimasi biaya.',
          developing: 'Selisih ukuran 3–5 mm, rapi namun label kurang informatif.',
          needsGuidance: 'Ukuran prototipe menyimpang > 5 mm dari perhitungan matematis.',
        },
        {
          assessmentType: 'Penilaian Kolaborasi',
          technique: 'Observasi selama kerja kelompok',
          indicator: 'Pembagian peran aktif, mendengar argumen, dan saling memverifikasi.',
          proficient: 'Seluruh anggota berkontribusi seimbang dan proaktif mengecek hasil.',
          developing: 'Mayoritas aktif namun 1 anggota kurang terlibat saat presentasi.',
          needsGuidance: 'Pekerjaan didominasi satu orang tanpa diskusi tim.',
        },
        {
          assessmentType: 'Penilaian Komunikasi',
          technique: 'Rubrik presentasi Gallery Walk',
          indicator: 'Kejelasan narasi matematis dan jawaban atas pertanyaan audiens.',
          proficient: 'Penjelasan runtut, berbasis data biaya nyata, dan persuasif.',
          developing: 'Hasil akhir benar tetapi alur alasan matematis kurang terstruktur.',
          needsGuidance: 'Hanya membaca angka tanpa menjelaskan makna efisiensi bahan.',
        },
        {
          assessmentType: 'Sumatif Reflektif',
          technique: 'Jurnal refleksi & soal evaluasi akhir',
          indicator: 'Menerapkan optimasi pada kasus baru yang berbeda.',
          proficient: 'Menyelesaikan kasus baru tepat dan refleksi mendalam serta realistis.',
          developing: 'Menyelesaikan sebagian besar langkah kasus baru dengan benar.',
          needsGuidance: 'Perlu pendampingan remedial pada konsep pemodelan awal.',
        },
      ],
      resourcesTable: [
        { category: 'Buku Teks Utama', title: 'Matematika Tingkat Lanjut SMA Kelas XII (Kemendikbudristek)', usage: 'Acuan teori turunan, uji stasioner, dan integral tentu.', notes: 'Bab Aplikasi Kalkulus' },
        { category: 'Aplikasi Grafik', title: 'GeoGebra Classic & Graphing Calculator', usage: 'Uji dinamika slider dimensi kotak dan visualisasi luas kurva.', notes: 'Diakses per kelompok' },
        { category: 'Alat Peraga Nyata', title: '3 sampel kotak kemasan produk lokal kantin sekolah', usage: 'Stimulus kontekstual pada awal pertemuan 1.', notes: 'Disiapkan guru' },
        { category: 'Bahan Proyek', title: 'Karton duplex, penggaris besi, gunting, lem kertas', usage: 'Pembuatan prototipe fisik kemasan ukuran optimum.', notes: '1 paket per tim' },
        { category: 'Lembar Kerja', title: 'LKPD Proyek Kemasan Hemat Bahan (versi dasar & lanjut)', usage: 'Panduan investigasi terstruktur 2 pertemuan.', notes: 'Format cetak A4/F4' },
        { category: 'Rubrik Penilaian', title: 'Lembar observasi kolaborasi & rubrik Gallery Walk', usage: 'Instrumen evaluasi formatif dan produk.', notes: 'Disimpan di arsip guru' },
        { category: 'Sumber Referensi', title: 'Video singkat prinsip efisiensi kemasan industri (4 menit)', usage: 'Menghubungkan pelajaran kelas dengan profesi insinyur.', notes: 'Diputar di awal P1' },
        { category: 'Sumber Ekstensi', title: 'Bank soal pengayaan UTBK/SNBT materi optimasi & integral', usage: 'Tantangan tambahan bagi siswa kelompok siap mandiri.', notes: 'Lampiran pertemuan 2' },
      ],
    },
    revisions: [
      {
        id: 'rev-02a',
        version: 1,
        label: 'Draf awal 2 pertemuan',
        savedAt: '2026-12-18T08:00:00',
        content: null as unknown as RpmDocument['content'],
      },
      {
        id: 'rev-02b',
        version: 2,
        label: 'Penambahan 8 baris rubrik asesmen & tabel sumber belajar',
        savedAt: '2026-12-19T07:20:00',
        content: null as unknown as RpmDocument['content'],
      },
    ],
  },
];

// Populate revision snapshots cleanly without circular references
SEED_RPMS[0].revisions[0].content = structuredClone(SEED_RPMS[0].content);
SEED_RPMS[1].revisions[0].content = structuredClone(SEED_RPMS[1].content);
SEED_RPMS[1].revisions[1].content = structuredClone(SEED_RPMS[1].content);
