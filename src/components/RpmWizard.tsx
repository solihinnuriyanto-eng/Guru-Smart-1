import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Plus,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { AtpItem, CpItem, RpmContent, RpmDocument, TeacherProfile } from '../types';
import { CLASS_LIST } from '../data/seed';
import { GRADUATE_DIMENSIONS, LEARNING_MODELS, PHASE_OPTIONS } from '../data/rpmSeed';
import { TODAY_ISO, generateId } from '../utils/helpers';

interface RpmWizardProps {
  profile: TeacherProfile;
  cps: CpItem[];
  atps: AtpItem[];
  initialCpId?: string;
  onCancel: () => void;
  onManageCpAtp: () => void;
  onCreated: (doc: RpmDocument) => void;
}

const STEPS = [
  { num: 1, title: 'Identitas & Topik', desc: 'Profil guru, kelas, dan durasi' },
  { num: 2, title: 'CP & ATP Tersimpan', desc: 'Ambil rujukan kurikulum' },
  { num: 3, title: 'Pedagogi & Konteks', desc: 'Model & kebutuhan siswa' },
  { num: 4, title: 'Tinjau & Buat RPM', desc: 'Hasilkan dokumen mendalam' },
];

const inputCls =
  'h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15';

const textareaCls =
  'w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15';

export function RpmWizard({
  profile,
  cps,
  atps,
  initialCpId,
  onCancel,
  onManageCpAtp,
  onCreated,
}: RpmWizardProps) {
  const defaultCpId = initialCpId && cps.some((c) => c.id === initialCpId) ? initialCpId : cps[0]?.id ?? '';
  const defaultCp = cps.find((c) => c.id === defaultCpId);

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [className, setClassName] = useState<string>(CLASS_LIST[0]);
  const [phase, setPhase] = useState<string>(defaultCp?.phase ?? PHASE_OPTIONS[0]);
  const [durationJP, setDurationJP] = useState('2 JP (90 menit)');
  const [meetingCount, setMeetingCount] = useState(1);
  const [lessonDate, setLessonDate] = useState(TODAY_ISO);

  // Step 2: Saved CP & ATP selection
  const [selectedCpId, setSelectedCpId] = useState<string>(defaultCpId);
  const [selectedAtpIds, setSelectedAtpIds] = useState<string[]>(() =>
    atps.filter((a) => a.cpId === defaultCpId).slice(0, 2).map((a) => a.id)
  );

  // Step 3: Pedagogy & context
  const [model, setModel] = useState<string>(LEARNING_MODELS[0]);
  const [graduateDimensions, setGraduateDimensions] = useState<string[]>([
    'Penalaran Kritis',
    'Kolaborasi',
    'Komunikasi',
  ]);
  const [studentCharacteristics, setStudentCharacteristics] = useState(
    'Peserta didik memiliki gaya belajar beragam (visual dan diskusi kelompok); sebagian masih membutuhkan contoh bertahap sebelum mengerjakan soal kontekstual mandiri.'
  );
  const [facilities, setFacilities] = useState(
    'Proyektor LCD, papan tulis, gawai siswa/lab komputer, dan LKPD cetak.'
  );
  const [partnership, setPartnership] = useState(
    'Diskusi kelompok heterogen serta pengamatan kasus nyata di lingkungan sekolah.'
  );
  const [digitalIntegration, setDigitalIntegration] = useState(
    'Simulasi visual interaktif, presentasi kolaboratif, dan kuis formatif digital.'
  );
  const [differentiationNotes, setDifferentiationNotes] = useState(
    'Sediakan panduan terstruktur untuk siswa butuh pendampingan serta soal pengayaan untuk siswa mahir.'
  );
  const [extraNotes, setExtraNotes] = useState('');

  // Generation status
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedCp = cps.find((c) => c.id === selectedCpId) ?? null;
  const availableAtps = useMemo(
    () => atps.filter((a) => a.cpId === selectedCpId),
    [atps, selectedCpId]
  );
  const chosenAtps = useMemo(
    () => availableAtps.filter((a) => selectedAtpIds.includes(a.id)),
    [availableAtps, selectedAtpIds]
  );

  const handleSelectCp = (cpId: string) => {
    setSelectedCpId(cpId);
    const cp = cps.find((c) => c.id === cpId);
    if (cp) setPhase(cp.phase);
    const linked = atps.filter((a) => a.cpId === cpId);
    setSelectedAtpIds(linked.slice(0, 2).map((a) => a.id));
  };

  const toggleAtp = (id: string) => {
    setSelectedAtpIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleDimension = (dim: string) => {
    setGraduateDimensions((prev) =>
      prev.includes(dim) ? prev.filter((item) => item !== dim) : [...prev, dim]
    );
  };

  const canGoNext = () => {
    if (step === 1) return topic.trim().length >= 3 && className.trim().length > 0;
    if (step === 2) return Boolean(selectedCp) && chosenAtps.length > 0;
    if (step === 3) return graduateDimensions.length > 0;
    return true;
  };

  const handleGenerate = async () => {
    if (!selectedCp || chosenAtps.length === 0) {
      setErrorMsg('Pilih CP dan minimal satu ATP tersimpan terlebih dahulu.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const effectiveTitle = title.trim() || `RPM ${topic.trim()} — ${className}`;
      const response = await fetch('/api/rpm/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacher: {
            name: profile.name,
            nip: profile.nip,
            school: profile.school,
            subject: profile.subject,
            semester: profile.semester,
          },
          lesson: {
            title: effectiveTitle,
            topic: topic.trim(),
            className,
            phase,
            durationJP,
            meetingCount,
            lessonDate,
          },
          cp: {
            code: selectedCp.code,
            element: selectedCp.element,
            description: selectedCp.description,
          },
          atpList: chosenAtps.map((a) => ({
            code: a.code,
            objective: a.objective,
            indicator: a.indicator,
          })),
          pedagogy: {
            model,
            graduateDimensions,
            studentCharacteristics,
            facilities,
            partnership,
            digitalIntegration,
            differentiationNotes,
            extraNotes,
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.rpm) {
        setErrorMsg(
          typeof data?.error === 'string'
            ? data.error
            : 'Terjadi kendala saat membuat RPM. Silakan coba kembali.'
        );
        return;
      }

      const ai = data.rpm as Partial<RpmContent> & { title?: string };
      const nowIso = new Date().toISOString();
      const content: RpmContent = {
        studentReadinessHtml: ai.studentReadinessHtml ?? '',
        materialContextHtml: ai.materialContextHtml ?? '',
        crossDisciplineHtml: ai.crossDisciplineHtml ?? '',
        learningDesignSummaryHtml: ai.learningDesignSummaryHtml ?? '',
        understandingHtml: ai.understandingHtml ?? '',
        applyingHtml: ai.applyingHtml ?? '',
        reflectingHtml: ai.reflectingHtml ?? '',
        differentiationHtml: ai.differentiationHtml ?? '',
        worksheetHtml: ai.worksheetHtml ?? '',
        stepsTable: Array.isArray(ai.stepsTable) ? ai.stepsTable : [],
        assessmentTable: Array.isArray(ai.assessmentTable) ? ai.assessmentTable : [],
        resourcesTable: Array.isArray(ai.resourcesTable) ? ai.resourcesTable : [],
      };

      const finalTitle = ai.title?.trim() || effectiveTitle;
      const newDoc: RpmDocument = {
        id: generateId('rpm'),
        title: finalTitle,
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        source: 'ai',
        input: {
          teacherName: profile.name,
          teacherNip: profile.nip,
          school: profile.school,
          subject: profile.subject,
          semester: profile.semester,
          title: finalTitle,
          topic: topic.trim(),
          className,
          phase,
          durationJP,
          meetingCount,
          lessonDate,
          cpId: selectedCp.id,
          cpCode: selectedCp.code,
          cpElement: selectedCp.element,
          cpDescription: selectedCp.description,
          atpIds: chosenAtps.map((a) => a.id),
          atpSnapshots: chosenAtps.map((a) => ({
            code: a.code,
            objective: a.objective,
            indicator: a.indicator,
          })),
          model,
          graduateDimensions,
          studentCharacteristics,
          facilities,
          partnership,
          digitalIntegration,
          differentiationNotes,
          extraNotes,
        },
        content,
        revisions: [
          {
            id: generateId('rev'),
            version: 1,
            label: 'Hasil awal AI RPM Generator',
            savedAt: nowIso,
            content: structuredClone(content),
          },
        ],
      };

      onCreated(newDoc);
    } catch {
      setErrorMsg('Koneksi ke server AI gagal. Periksa jaringan Anda lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-slate-900 mb-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Daftar RPM
          </button>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Wizard AI RPM Generator
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Susun Rencana Pembelajaran Mendalam kontekstual dalam 4 langkah mudah.
          </p>
        </div>
      </div>

      {/* Stepper indicator */}
      <nav aria-label="Tahapan wizard" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((s) => {
          const isCurrent = step === s.num;
          const isDone = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num <= step || (s.num === step + 1 && canGoNext())) setStep(s.num);
              }}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                isCurrent
                  ? 'border-[#2563EB] bg-blue-50/50'
                  : isDone
                  ? 'border-slate-200 bg-white hover:border-slate-300'
                  : 'border-slate-200/80 bg-white/60 opacity-75'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                  isCurrent
                    ? 'bg-[#2563EB] text-white'
                    : isDone
                    ? 'bg-[#0C192F] text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[13px] font-semibold text-slate-900">
                  {s.title}
                </p>
                <p className="truncate text-[11.5px] text-slate-500">{s.desc}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Main wizard card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                1. Identitas Guru &amp; Topik Pembelajaran
              </h2>
              <p className="mt-1 text-[13px] text-slate-500">
                Informasi guru diambil otomatis dari Pengaturan ({profile.name} · {profile.school} · {profile.subject}).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-medium text-slate-700">
                  Topik / Materi Pokok <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Penerapan Turunan untuk Masalah Optimasi Luas & Biaya"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-medium text-slate-700">
                  Judul Dokumen RPM (opsional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Otomatis dibuat dari topik jika dikosongkan"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Kelas</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className={inputCls}
                >
                  {CLASS_LIST.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Fase</label>
                <select
                  value={phase}
                  onChange={(e) => setPhase(e.target.value)}
                  className={inputCls}
                >
                  {PHASE_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Alokasi Waktu</label>
                <input
                  type="text"
                  value={durationJP}
                  onChange={(e) => setDurationJP(e.target.value)}
                  placeholder="2 JP (90 menit)"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-slate-700">Pertemuan</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={meetingCount}
                    onChange={(e) => setMeetingCount(Math.max(1, Number(e.target.value) || 1))}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-slate-700">Tanggal</label>
                  <input
                    type="date"
                    value={lessonDate}
                    onChange={(e) => setLessonDate(e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Saved CP & ATP Picker */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  2. Ambil Data CP &amp; ATP Tersimpan
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">
                  Pilih satu Capaian Pembelajaran (CP) lalu centang butir Alur Tujuan Pembelajaran (ATP) yang relevan.
                </p>
              </div>
              <button
                type="button"
                onClick={onManageCpAtp}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Kelola Bank CP &amp; ATP
              </button>
            </div>

            {cps.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center">
                <p className="text-sm text-slate-600">
                  Belum ada data CP tersimpan. Tambahkan CP dan ATP terlebih dahulu.
                </p>
                <button
                  type="button"
                  onClick={onManageCpAtp}
                  className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-medium text-white"
                >
                  Buka Bank CP &amp; ATP
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 space-y-2.5">
                  <p className="text-[12px] font-semibold text-slate-600">Pilih CP</p>
                  {cps.map((cp) => {
                    const active = cp.id === selectedCpId;
                    return (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => handleSelectCp(cp.id)}
                        className={`block w-full rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-[#2563EB] bg-blue-50/50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <p className="font-mono text-[12px] font-semibold text-blue-700">
                          {cp.code} · {cp.phase}
                        </p>
                        <p className="mt-0.5 text-[13.5px] font-semibold text-slate-900">
                          {cp.element}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[12px] text-slate-600 leading-relaxed">
                          {cp.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-semibold text-slate-600">
                      Pilih ATP dari {selectedCp?.code ?? 'CP'}
                    </p>
                    <span className="text-[12px] text-slate-500 tabular-nums">
                      {chosenAtps.length} terpilih
                    </span>
                  </div>

                  {selectedCp && (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-[12.5px] text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Rumusan CP: </span>
                      {selectedCp.description}
                    </div>
                  )}

                  {availableAtps.length === 0 ? (
                    <p className="py-6 text-[13px] text-slate-500">
                      Belum ada ATP untuk CP ini. Tambahkan ATP di menu Bank CP &amp; ATP.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {availableAtps.map((atp) => {
                        const checked = selectedAtpIds.includes(atp.id);
                        return (
                          <label
                            key={atp.id}
                            className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                              checked
                                ? 'border-[#2563EB] bg-blue-50/40'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAtp(atp.id)}
                              className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[12px] text-slate-500">
                                <span className="font-mono font-semibold text-slate-900">
                                  {atp.code}
                                </span>
                                <span aria-hidden="true"> · </span>
                                {atp.className}
                                <span aria-hidden="true"> · </span>
                                {atp.durationJP}
                              </p>
                              <p className="mt-1 text-[13.5px] font-medium text-slate-900 leading-snug">
                                {atp.objective}
                              </p>
                              <p className="mt-1 text-[12px] text-slate-500">
                                Indikator: {atp.indicator}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Pedagogy & Classroom Context */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                3. Pendekatan Pedagogis &amp; Konteks Kelas
              </h2>
              <p className="mt-1 text-[13px] text-slate-500">
                Semakin spesifik konteks kelas Anda, semakin tajam dan aplikatif RPM yang dihasilkan AI.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Model Pembelajaran</label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className={inputCls}
                >
                  {LEARNING_MODELS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Sarana &amp; Prasarana</label>
                <input
                  type="text"
                  value={facilities}
                  onChange={(e) => setFacilities(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-[13px] font-medium text-slate-700">
                  Dimensi Profil Lulusan (pilih minimal 1)
                </label>
                <div className="flex flex-wrap gap-2">
                  {GRADUATE_DIMENSIONS.map((dim) => {
                    const active = graduateDimensions.includes(dim);
                    return (
                      <button
                        key={dim}
                        type="button"
                        onClick={() => toggleDimension(dim)}
                        aria-pressed={active}
                        className={`h-8 rounded-lg border px-3 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#0C192F] bg-[#0C192F] text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {dim}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[13px] font-medium text-slate-700">
                  Karakteristik &amp; Kesiapan Peserta Didik
                </label>
                <textarea
                  rows={2}
                  value={studentCharacteristics}
                  onChange={(e) => setStudentCharacteristics(e.target.value)}
                  className={textareaCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">
                  Kemitraan &amp; Lingkungan Belajar
                </label>
                <textarea
                  rows={2}
                  value={partnership}
                  onChange={(e) => setPartnership(e.target.value)}
                  className={textareaCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">
                  Pemanfaatan Digital
                </label>
                <textarea
                  rows={2}
                  value={digitalIntegration}
                  onChange={(e) => setDigitalIntegration(e.target.value)}
                  className={textareaCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">
                  Strategi Diferensiasi
                </label>
                <textarea
                  rows={2}
                  value={differentiationNotes}
                  onChange={(e) => setDifferentiationNotes(e.target.value)}
                  className={textareaCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">
                  Catatan Khusus Guru (opsional)
                </label>
                <textarea
                  rows={2}
                  value={extraNotes}
                  onChange={(e) => setExtraNotes(e.target.value)}
                  placeholder="Contoh: Fokuskan studi kasus pada lingkungan sekolah atau proyek kelompok..."
                  className={textareaCls}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Generate */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                4. Tinjau Data &amp; Buat RPM Mendalam
              </h2>
              <p className="mt-1 text-[13px] text-slate-500">
                Periksa ringkasan di bawah ini. AI akan menyusun RPM sistematis lengkap dengan narasi Memahami–Mengaplikasi–Merefleksi, tabel langkah pembelajaran, rubrik asesmen, dan LKPD siap pakai.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2">
                <p className="font-display text-xs font-semibold text-slate-500">Identitas &amp; Jadwal</p>
                <p className="font-semibold text-slate-900">{profile.name}</p>
                <p className="text-slate-600">{profile.school} · {profile.subject} ({profile.semester})</p>
                <p className="text-slate-700">
                  <strong>Topik:</strong> {topic}
                </p>
                <p className="text-slate-600 tabular-nums">
                  {className} ({phase}) · {durationJP} · {meetingCount} pertemuan
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2">
                <p className="font-display text-xs font-semibold text-slate-500">Desain Pedagogis</p>
                <p className="font-semibold text-slate-900">{model}</p>
                <p className="text-slate-600">{graduateDimensions.join(' · ')}</p>
                <p className="text-slate-600 line-clamp-2">{studentCharacteristics}</p>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2 md:col-span-2">
                <p className="font-display text-xs font-semibold text-slate-500">
                  CP &amp; ATP Rujukan ({chosenAtps.length} butir dipilih)
                </p>
                <p className="text-slate-800">
                  <span className="font-mono font-semibold text-blue-700">{selectedCp?.code}</span>
                  {' — '}
                  {selectedCp?.element}: {selectedCp?.description}
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-700">
                  {chosenAtps.map((a) => (
                    <li key={a.id}>
                      <span className="font-mono text-[12px] font-semibold">{a.code}:</span>{' '}
                      {a.objective}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3.5 text-[13px] text-blue-900">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Sedang menyusun RPM mendalam dengan AI...</p>
                  <p className="text-[12px] text-blue-700">
                    Menyelaraskan CP/ATP, menyusun pengalaman belajar, tabel langkah, rubrik asesmen, dan LKPD kontekstual.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Wizard footer controls */}
        <div className="mt-7 flex items-center justify-between gap-3 pt-5 border-t border-slate-100">
          <button
            type="button"
            disabled={loading}
            onClick={() => (step === 1 ? onCancel() : setStep((s) => s - 1))}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {step === 1 ? 'Batal' : 'Sebelumnya'}
          </button>

          {step < 4 ? (
            <button
              type="button"
              disabled={!canGoNext()}
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0C192F] px-5 text-[13px] font-medium text-white hover:bg-[#1A2F54] disabled:opacity-40 transition-colors"
            >
              Lanjut
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loading || !canGoNext()}
              onClick={handleGenerate}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              )}
              {loading ? 'Menyusun RPM...' : 'Buat RPM Mendalam dengan AI'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
