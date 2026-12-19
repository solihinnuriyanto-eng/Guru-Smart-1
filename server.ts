import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Initialize server-side Gemini client with required telemetry header
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface GenerateRpmRequest {
  teacher: {
    name: string;
    nip: string;
    school: string;
    subject: string;
    semester: string;
  };
  lesson: {
    title: string;
    topic: string;
    className: string;
    phase: string;
    durationJP: string;
    meetingCount: number;
    lessonDate: string;
  };
  cp: {
    code: string;
    element: string;
    description: string;
  };
  atpList: Array<{
    code: string;
    objective: string;
    indicator: string;
  }>;
  pedagogy: {
    model: string;
    graduateDimensions: string[];
    studentCharacteristics: string;
    facilities: string;
    partnership: string;
    digitalIntegration: string;
    differentiationNotes: string;
    extraNotes: string;
  };
}

const RPM_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    studentReadinessHtml: { type: 'string' },
    materialContextHtml: { type: 'string' },
    crossDisciplineHtml: { type: 'string' },
    learningDesignSummaryHtml: { type: 'string' },
    understandingHtml: { type: 'string' },
    applyingHtml: { type: 'string' },
    reflectingHtml: { type: 'string' },
    differentiationHtml: { type: 'string' },
    worksheetHtml: { type: 'string' },
    stepsTable: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stage: { type: 'string' },
          duration: { type: 'string' },
          principle: { type: 'string' },
          teacherActivity: { type: 'string' },
          studentActivity: { type: 'string' },
        },
        required: ['stage', 'duration', 'principle', 'teacherActivity', 'studentActivity'],
      },
    },
    assessmentTable: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          assessmentType: { type: 'string' },
          technique: { type: 'string' },
          indicator: { type: 'string' },
          proficient: { type: 'string' },
          developing: { type: 'string' },
          needsGuidance: { type: 'string' },
        },
        required: [
          'assessmentType',
          'technique',
          'indicator',
          'proficient',
          'developing',
          'needsGuidance',
        ],
      },
    },
    resourcesTable: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          title: { type: 'string' },
          usage: { type: 'string' },
          notes: { type: 'string' },
        },
        required: ['category', 'title', 'usage', 'notes'],
      },
    },
  },
  required: [
    'title',
    'studentReadinessHtml',
    'materialContextHtml',
    'crossDisciplineHtml',
    'learningDesignSummaryHtml',
    'understandingHtml',
    'applyingHtml',
    'reflectingHtml',
    'differentiationHtml',
    'worksheetHtml',
    'stepsTable',
    'assessmentTable',
    'resourcesTable',
  ],
};

function sanitizeString(value: unknown, maxLen = 4000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'guru-smart-api',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/rpm/generate', async (req: Request, res: Response) => {
  try {
    const body = req.body as Partial<GenerateRpmRequest> | undefined;
    if (!body || !body.teacher || !body.lesson || !body.cp || !Array.isArray(body.atpList)) {
      res.status(400).json({
        error: 'Data input RPM tidak lengkap. Pastikan identitas guru, topik, CP, dan ATP telah dipilih.',
      });
      return;
    }

    const topic = sanitizeString(body.lesson.topic, 300);
    const className = sanitizeString(body.lesson.className, 100);
    const cpDesc = sanitizeString(body.cp.description, 3000);
    const validAtps = body.atpList.filter(
      (item) => item && typeof item.objective === 'string' && item.objective.trim().length > 0
    );
    if (!topic || !className || !cpDesc || validAtps.length === 0) {
      res.status(400).json({
        error: 'Topik materi, kelas, CP, dan minimal satu ATP wajib diisi sebelum membuat RPM.',
      });
      return;
    }

    const ai = getGeminiClient();
    const safeMeetingCount = Math.min(20, Math.max(1, Math.round(Number(body.lesson.meetingCount) || 1)));

    const formattedAtp = validAtps
      .slice(0, 8)
      .map(
        (item, idx) =>
          `${idx + 1}. [${sanitizeString(item.code, 40)}] ${sanitizeString(item.objective, 600)} (Indikator: ${sanitizeString(item.indicator, 600)})`
      )
      .join('\n');

    const dimensions = Array.isArray(body.pedagogy?.graduateDimensions)
      ? body.pedagogy!.graduateDimensions.map((d) => sanitizeString(d, 80)).filter(Boolean).join(', ')
      : 'Penalaran Kritis, Kolaborasi, Komunikasi';

    const systemInstruction = `Anda adalah pakar kurikulum pendidikan Indonesia (Kurikulum Merdeka & Pembelajaran Mendalam / Deep Learning Kemendikdasmen) yang menyusun Rencana Pembelajaran Mendalam (RPM) siap pakai di kelas nyata.

Aturan wajib:
1. Seluruh isi WAJIB dalam Bahasa Indonesia akademik yang jernih, praktis, hangat, dan sistematis.
2. DILARANG menghasilkan template kosong, tanda kurung placeholder seperti [isi di sini], atau kalimat klise umum. Setiap paragraf, pertanyaan pemantik, aktivitas guru-siswa, rubrik asesmen, dan LKPD harus konkret dan spesifik sesuai mata pelajaran, topik, kelas, fase, CP, ATP, karakteristik peserta didik, dan nama sekolah yang dikirim pengguna.
3. Pada kolom berakhiran "Html", gunakan HTML semantik sederhana saja: <p>, <strong>, <em>, <ul>, <ol>, <li>, <h4>, <blockquote>. DILARANG memakai tag <html>, <body>, <script>, <style>, atribut style="", atau <table> di dalam field Html.
4. Pastikan prinsip Pembelajaran Mendalam (Berkesadaran / Mindful, Bermakna / Meaningful, Menggembirakan / Joyful) terlihat nyata dalam aktivitas Memahami, Mengaplikasi, dan Merefleksi.
5. Buat minimal 5 baris terperinci pada stepsTable (Pendahuluan, Inti-Memahami, Inti-Mengaplikasi, Inti-Merefleksi, Penutup) dengan total alokasi waktu sesuai input durasi JP.
6. Buat minimal 3 baris pada assessmentTable (Asesmen Awal/Diagnostik, Asesmen Formatif Proses, Asesmen Sumatif Produk/Tes) lengkap dengan kriteria rubrik yang dapat diamati dan terukur.
7. Buat minimal 4 baris pada resourcesTable (Buku/Modul, Media Digital/Simulasi, LKPD/Alat Peraga, Lingkungan/Sumber Kontekstual).`;

    const prompt = `Susunlah dokumen Rencana Pembelajaran Mendalam (RPM) lengkap dan kontekstual berdasarkan data berikut:

INFORMASI GURU & SEKOLAH
- Nama Guru: ${sanitizeString(body.teacher.name, 160)}
- NIP: ${sanitizeString(body.teacher.nip, 80)}
- Sekolah: ${sanitizeString(body.teacher.school, 200)}
- Mata Pelajaran: ${sanitizeString(body.teacher.subject, 120)}
- Semester / Tahun Ajaran: ${sanitizeString(body.teacher.semester, 100)}

IDENTITAS PEMBELAJARAN
- Judul RPM: ${sanitizeString(body.lesson.title, 220) || `RPM ${topic}`}
- Topik / Materi Pokok: ${topic}
- Kelas / Fase: ${className} (${sanitizeString(body.lesson.phase, 60)})
- Alokasi Waktu: ${sanitizeString(body.lesson.durationJP, 100)}
- Jumlah Pertemuan: ${safeMeetingCount} pertemuan
- Tanggal Pelaksanaan: ${sanitizeString(body.lesson.lessonDate, 40)}

CAPAIAN PEMBELAJARAN (CP) TERPILIH
- Kode / Elemen: ${sanitizeString(body.cp.code, 60)} — ${sanitizeString(body.cp.element, 120)}
- Rumusan CP: ${cpDesc}

ALUR TUJUAN PEMBELAJARAN (ATP) TERPILIH
${formattedAtp}

DESAIN PEDAGOGIS & KONTEKS KELAS
- Model Pembelajaran: ${sanitizeString(body.pedagogy?.model, 120)}
- Dimensi Profil Lulusan: ${dimensions}
- Karakteristik & Kesiapan Siswa: ${sanitizeString(body.pedagogy?.studentCharacteristics, 1000) || 'Peserta didik beragam gaya belajar visual, auditori, dan kinestetik dengan sebagian membutuhkan scaffolding bertahap.'}
- Sarana & Prasarana: ${sanitizeString(body.pedagogy?.facilities, 600) || 'Papan tulis, proyektor, gawai siswa/lab sekolah, LKPD cetak.'}
- Kemitraan Pembelajaran: ${sanitizeString(body.pedagogy?.partnership, 600) || 'Diskusi antarkelompok dan keterlibatan orang tua/lingkungan sekitar.'}
- Pemanfaatan Digital: ${sanitizeString(body.pedagogy?.digitalIntegration, 600) || 'Simulasi interaktif, kuis formatif digital, dan presentasi kolaboratif.'}
- Kebutuhan Diferensiasi: ${sanitizeString(body.pedagogy?.differentiationNotes, 800) || 'Diferensiasi konten, proses, dan produk sesuai kesiapan belajar siswa.'}
- Catatan Tambahan Guru: ${sanitizeString(body.pedagogy?.extraNotes, 800) || 'Tidak ada.'}

Pastikan bagian worksheetHtml memuat rancangan LKPD ringkas lengkap dengan 2-3 soal/studi kasus kontekstual nyata dan panduan diskusi kelompok yang bisa langsung dicetak dan dipakai ${sanitizeString(body.teacher.name, 120)} di kelas ${className}.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      generation_config: {
        thinking_level: 'medium',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RPM_RESPONSE_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: 'Model AI tidak mengembalikan konten RPM. Silakan coba beberapa saat lagi.',
      });
      return;
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      res.status(502).json({
        error: 'Format respons AI tidak valid. Silakan ulangi pembuatan RPM.',
      });
      return;
    }

    res.json({ rpm: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[AI RPM Generator Error]', message);

    if (message === 'MISSING_API_KEY') {
      res.status(500).json({
        error: 'Kunci API Gemini belum terpasang. Periksa konfigurasi di panel Settings > Secrets.',
      });
      return;
    }
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
      res.status(403).json({
        error: 'Kunci API Gemini tidak valid atau belum memiliki akses. Periksa pengaturan di Settings > Secrets.',
      });
      return;
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error: 'Batas penggunaan API sementara tercapai. Tunggu beberapa saat lalu coba kembali.',
      });
      return;
    }
    res.status(500).json({
      error: 'Gagal membuat RPM dengan AI. Pastikan koneksi stabil lalu coba lagi.',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GURU SMART server berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
