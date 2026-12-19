import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Save,
  History,
  Eye,
  Plus,
  Trash2,
  Copy,
  RotateCcw,
  Check,
  Search,
  BookOpen,
  X,
} from 'lucide-react';
import {
  AtpItem,
  CpItem,
  RpmAssessmentRow,
  RpmContent,
  RpmDocument,
  RpmResourceRow,
  RpmStepRow,
  TeacherProfile,
} from '../types';
import { formatShortDate, generateId } from '../utils/helpers';
import { RichTextEditor } from './RichTextEditor';
import { EditableRpmTable } from './EditableRpmTable';
import { RpmWizard } from './RpmWizard';
import { RpmPreviewModal } from './RpmPreviewModal';

interface RpmWorkspaceProps {
  profile: TeacherProfile;
  cps: CpItem[];
  atps: AtpItem[];
  rpms: RpmDocument[];
  initialWizardCpId?: string | null;
  onClearInitialWizardCpId: () => void;
  onSaveRpm: (doc: RpmDocument, logActivity?: boolean) => void;
  onDeleteRpm: (id: string) => void;
  onOpenCpAtp: () => void;
  onToast: (msg: string) => void;
}

type EditorTab = 'identitas' | 'pengalaman' | 'tabel' | 'lampiran';

const EDITOR_TABS: { id: EditorTab; label: string }[] = [
  { id: 'identitas', label: '01. Identifikasi & Desain' },
  { id: 'pengalaman', label: '02. Pengalaman Belajar' },
  { id: 'tabel', label: '03. Tabel Langkah & Asesmen' },
  { id: 'lampiran', label: '04. Diferensiasi & LKPD' },
];

export function RpmWorkspace({
  profile,
  cps,
  atps,
  rpms,
  initialWizardCpId,
  onClearInitialWizardCpId,
  onSaveRpm,
  onDeleteRpm,
  onOpenCpAtp,
  onToast,
}: RpmWorkspaceProps) {
  const [mode, setMode] = useState<'list' | 'wizard' | 'editor'>(() =>
    initialWizardCpId ? 'wizard' : 'list'
  );
  const [wizardCpId, setWizardCpId] = useState<string | undefined>(
    initialWizardCpId ?? undefined
  );
  const [activeDoc, setActiveDoc] = useState<RpmDocument | null>(null);
  const [editorTab, setEditorTab] = useState<EditorTab>('identitas');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [autosaveState, setAutosaveState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [lastSavedLabel, setLastSavedLabel] = useState('');
  const [revisionNote, setRevisionNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const dirtyTimer = useRef<number | null>(null);

  useEffect(() => {
    if (initialWizardCpId) {
      setWizardCpId(initialWizardCpId);
      setMode('wizard');
      onClearInitialWizardCpId();
    }
  }, [initialWizardCpId, onClearInitialWizardCpId]);

  // Autosave debounced when editing activeDoc
  const scheduleAutosave = (nextDoc: RpmDocument) => {
    setActiveDoc(nextDoc);
    setAutosaveState('saving');
    if (dirtyTimer.current) {
      window.clearTimeout(dirtyTimer.current);
    }
    dirtyTimer.current = window.setTimeout(() => {
      const updated = { ...nextDoc, updatedAt: new Date().toISOString() };
      onSaveRpm(updated, false);
      setAutosaveState('saved');
      const now = new Date();
      setLastSavedLabel(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
    }, 900);
  };

  useEffect(() => {
    return () => {
      if (dirtyTimer.current) window.clearTimeout(dirtyTimer.current);
    };
  }, []);

  const updateContent = <K extends keyof RpmContent>(key: K, value: RpmContent[K]) => {
    if (!activeDoc) return;
    scheduleAutosave({
      ...activeDoc,
      content: {
        ...activeDoc.content,
        [key]: value,
      },
    });
  };

  const handleSaveNamedRevision = () => {
    if (!activeDoc) return;
    if (dirtyTimer.current) window.clearTimeout(dirtyTimer.current);
    const nextVersion =
      activeDoc.revisions.reduce((max, rev) => Math.max(max, rev.version), 0) + 1;
    const nowIso = new Date().toISOString();
    const label = revisionNote.trim() || `Revisi tersimpan v${nextVersion}`;
    const updated: RpmDocument = {
      ...activeDoc,
      updatedAt: nowIso,
      revisions: [
        {
          id: generateId('rev'),
          version: nextVersion,
          label,
          savedAt: nowIso,
          content: structuredClone(activeDoc.content),
        },
        ...activeDoc.revisions,
      ].slice(0, 10),
    };
    setActiveDoc(updated);
    onSaveRpm(updated, true);
    setRevisionNote('');
    setAutosaveState('saved');
    const now = new Date();
    setLastSavedLabel(
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    );
    onToast(`Revisi v${nextVersion} berhasil disimpan.`);
  };

  const handleRestoreRevision = (revId: string) => {
    if (!activeDoc) return;
    const target = activeDoc.revisions.find((r) => r.id === revId);
    if (!target) return;

    const nowIso = new Date().toISOString();
    const backupVersion =
      activeDoc.revisions.reduce((max, rev) => Math.max(max, rev.version), 0) + 1;
    const updated: RpmDocument = {
      ...activeDoc,
      updatedAt: nowIso,
      content: structuredClone(target.content),
      revisions: [
        {
          id: generateId('rev'),
          version: backupVersion,
          label: `Cadangan sebelum pulihkan v${target.version}`,
          savedAt: nowIso,
          content: structuredClone(activeDoc.content),
        },
        ...activeDoc.revisions,
      ].slice(0, 10),
    };
    setActiveDoc(updated);
    onSaveRpm(updated, true);
    setAutosaveState('saved');
    setHistoryOpen(false);
    onToast(`Isi dokumen dipulihkan ke versi ${target.version}.`);
  };

  const handleDuplicate = (doc: RpmDocument) => {
    const nowIso = new Date().toISOString();
    const copy: RpmDocument = {
      ...structuredClone(doc),
      id: generateId('rpm'),
      title: `${doc.title} (Salinan)`,
      status: 'Draft',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    onSaveRpm(copy, true);
    onToast('Salinan RPM berhasil dibuat.');
  };

  const filteredRpms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...rpms]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter(
        (d) =>
          !q ||
          d.title.toLowerCase().includes(q) ||
          d.input.className.toLowerCase().includes(q) ||
          d.input.cpCode.toLowerCase().includes(q)
      );
  }, [rpms, search]);

  // --- Mode: Wizard ---
  if (mode === 'wizard') {
    return (
      <RpmWizard
        profile={profile}
        cps={cps}
        atps={atps}
        initialCpId={wizardCpId}
        onCancel={() => {
          setWizardCpId(undefined);
          setMode('list');
        }}
        onManageCpAtp={onOpenCpAtp}
        onCreated={(doc) => {
          onSaveRpm(doc, true);
          setActiveDoc(doc);
          setEditorTab('identitas');
          setAutosaveState('saved');
          setMode('editor');
          onToast('RPM mendalam berhasil dibuat dengan AI.');
        }}
      />
    );
  }

  // --- Mode: Rich Editor ---
  if (mode === 'editor' && activeDoc) {
    return (
      <div className="space-y-5">
        {/* Top editor action bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  if (dirtyTimer.current) {
                    window.clearTimeout(dirtyTimer.current);
                    onSaveRpm({ ...activeDoc, updatedAt: new Date().toISOString() }, false);
                  }
                  setMode('list');
                }}
                aria-label="Kembali ke daftar RPM"
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <input
                  type="text"
                  value={activeDoc.title}
                  onChange={(e) =>
                    scheduleAutosave({ ...activeDoc, title: e.target.value })
                  }
                  aria-label="Judul dokumen RPM"
                  className="w-full bg-transparent font-display text-lg sm:text-xl font-bold text-slate-900 focus:outline-none focus:underline decoration-blue-400 underline-offset-4"
                />
                <p className="mt-0.5 text-[12px] text-slate-500">
                  {activeDoc.input.className} · {activeDoc.input.cpCode} · {activeDoc.input.teacherName}
                  <span aria-hidden="true"> · </span>
                  <span className={autosaveState === 'saving' ? 'text-amber-700' : 'text-emerald-700'}>
                    {autosaveState === 'saving'
                      ? 'Menyimpan otomatis...'
                      : lastSavedLabel
                      ? `Tersimpan otomatis ${lastSavedLabel}`
                      : 'Tersimpan'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  scheduleAutosave({
                    ...activeDoc,
                    status: activeDoc.status === 'Draft' ? 'Siap Cetak' : 'Draft',
                  })
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  activeDoc.status === 'Siap Cetak'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {activeDoc.status === 'Siap Cetak' && <Check className="h-3.5 w-3.5" />}
                {activeDoc.status}
              </button>

              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <History className="h-4 w-4" aria-hidden="true" />
                Riwayat ({activeDoc.revisions.length})
              </button>

              <button
                type="button"
                onClick={handleSaveNamedRevision}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0C192F] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1A2F54] whitespace-nowrap"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Simpan Revisi
              </button>

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Preview &amp; Ekspor
              </button>
            </div>
          </div>

          {/* Section tabs */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {EDITOR_TABS.map((tab) => {
              const active = editorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`rounded-md px-3.5 py-2 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active editor body */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6">
          {editorTab === 'identitas' && (
            <>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-[13px] text-slate-700 space-y-1.5">
                <p>
                  <strong className="text-slate-900">Guru &amp; Sekolah:</strong>{' '}
                  {activeDoc.input.teacherName} (NIP. {activeDoc.input.teacherNip || '-'}) ·{' '}
                  {activeDoc.input.school}
                </p>
                <p>
                  <strong className="text-slate-900">CP Rujukan ({activeDoc.input.cpCode}):</strong>{' '}
                  {activeDoc.input.cpDescription}
                </p>
                <p>
                  <strong className="text-slate-900">Model &amp; Dimensi:</strong>{' '}
                  {activeDoc.input.model} · {activeDoc.input.graduateDimensions.join(', ')}
                </p>
              </div>

              <RichTextEditor
                label="Kesiapan & Karakteristik Peserta Didik"
                description="Gambaran awal kemampuan prasyarat, gaya belajar, dan dukungan belajar siswa."
                value={activeDoc.content.studentReadinessHtml}
                onChange={(html) => updateContent('studentReadinessHtml', html)}
              />

              <RichTextEditor
                label="Konteks & Relevansi Materi"
                description="Keterkaitan konsep inti dengan situasi nyata di sekitar peserta didik."
                value={activeDoc.content.materialContextHtml}
                onChange={(html) => updateContent('materialContextHtml', html)}
              />

              <RichTextEditor
                label="Integrasi Lintas Disiplin Ilmu"
                value={activeDoc.content.crossDisciplineHtml}
                onChange={(html) => updateContent('crossDisciplineHtml', html)}
              />

              <RichTextEditor
                label="Ringkasan Desain Pembelajaran"
                value={activeDoc.content.learningDesignSummaryHtml}
                onChange={(html) => updateContent('learningDesignSummaryHtml', html)}
              />
            </>
          )}

          {editorTab === 'pengalaman' && (
            <>
              <RichTextEditor
                label="1. Pengalaman Belajar — Memahami"
                description="Aktivitas membangun pemahaman konseptual dan pertanyaan pemantik yang bermakna."
                value={activeDoc.content.understandingHtml}
                onChange={(html) => updateContent('understandingHtml', html)}
                minHeightClass="min-h-[150px]"
              />

              <RichTextEditor
                label="2. Pengalaman Belajar — Mengaplikasi"
                description="Skenario kolaborasi, investigasi masalah nyata, dan eksperimen/pemodelan."
                value={activeDoc.content.applyingHtml}
                onChange={(html) => updateContent('applyingHtml', html)}
                minHeightClass="min-h-[160px]"
              />

              <RichTextEditor
                label="3. Pengalaman Belajar — Merefleksi"
                description="Panduan refleksi metakognitif siswa, umpan balik konstruktif, dan tindak lanjut."
                value={activeDoc.content.reflectingHtml}
                onChange={(html) => updateContent('reflectingHtml', html)}
                minHeightClass="min-h-[140px]"
              />
            </>
          )}

          {editorTab === 'tabel' && (
            <div className="space-y-8">
              <EditableRpmTable<RpmStepRow>
                title="Tabel Skenario Langkah Pembelajaran"
                description="Klik langsung sel untuk mengedit teks, tambahkan baris baru, atau atur urutan tahap."
                rows={activeDoc.content.stepsTable}
                onChange={(rows) => updateContent('stepsTable', rows)}
                emptyRowFactory={() => ({
                  stage: 'Tahap Baru',
                  duration: '10 menit',
                  principle: 'Bermakna',
                  teacherActivity: '',
                  studentActivity: '',
                })}
                columns={[
                  { key: 'stage', label: 'Tahap', widthClass: 'w-[16%]', rows: 2 },
                  { key: 'duration', label: 'Alokasi', widthClass: 'w-[11%]', rows: 2 },
                  { key: 'principle', label: 'Prinsip', widthClass: 'w-[14%]', rows: 2 },
                  { key: 'teacherActivity', label: 'Aktivitas Guru', widthClass: 'w-[30%]', rows: 3 },
                  { key: 'studentActivity', label: 'Aktivitas Peserta Didik', widthClass: 'w-[29%]', rows: 3 },
                ]}
              />

              <EditableRpmTable<RpmAssessmentRow>
                title="Tabel Asesmen & Rubrik Penilaian"
                description="Sesuaikan teknik asesmen, indikator ketercapaian, dan kriteria penilaian yang dapat diamati."
                rows={activeDoc.content.assessmentTable}
                onChange={(rows) => updateContent('assessmentTable', rows)}
                emptyRowFactory={() => ({
                  assessmentType: 'Formatif',
                  technique: '',
                  indicator: '',
                  proficient: '',
                  developing: '',
                  needsGuidance: '',
                })}
                columns={[
                  { key: 'assessmentType', label: 'Jenis', widthClass: 'w-[14%]', rows: 2 },
                  { key: 'technique', label: 'Teknik', widthClass: 'w-[15%]', rows: 2 },
                  { key: 'indicator', label: 'Indikator', widthClass: 'w-[18%]', rows: 3 },
                  { key: 'proficient', label: 'Mahir (4)', widthClass: 'w-[18%]', rows: 3 },
                  { key: 'developing', label: 'Cukup (3)', widthClass: 'w-[18%]', rows: 3 },
                  { key: 'needsGuidance', label: 'Perlu Bimbingan', widthClass: 'w-[17%]', rows: 3 },
                ]}
              />

              <EditableRpmTable<RpmResourceRow>
                title="Tabel Sumber Belajar & Media"
                rows={activeDoc.content.resourcesTable}
                onChange={(rows) => updateContent('resourcesTable', rows)}
                emptyRowFactory={() => ({
                  category: 'Media Digital',
                  title: '',
                  usage: '',
                  notes: '',
                })}
                columns={[
                  { key: 'category', label: 'Komponen', widthClass: 'w-[20%]', rows: 2 },
                  { key: 'title', label: 'Judul / Media', widthClass: 'w-[28%]', rows: 2 },
                  { key: 'usage', label: 'Cara Pemanfaatan', widthClass: 'w-[30%]', rows: 2 },
                  { key: 'notes', label: 'Keterangan', widthClass: 'w-[22%]', rows: 2 },
                ]}
              />
            </div>
          )}

          {editorTab === 'lampiran' && (
            <>
              <RichTextEditor
                label="Rencana Diferensiasi, Remedial & Pengayaan"
                description="Penyesuaian konten, proses, dan produk sesuai tingkat kesiapan belajar siswa."
                value={activeDoc.content.differentiationHtml}
                onChange={(html) => updateContent('differentiationHtml', html)}
                minHeightClass="min-h-[150px]"
              />

              <RichTextEditor
                label="Lampiran LKPD Kontekstual & Soal Pemantik"
                description="Lembar kerja siap cetak lengkap dengan kasus nyata dan panduan diskusi kelompok."
                value={activeDoc.content.worksheetHtml}
                onChange={(html) => updateContent('worksheetHtml', html)}
                minHeightClass="min-h-[200px]"
              />
            </>
          )}
        </div>

        {/* Revision history drawer */}
        {historyOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-[#081121]/50 backdrop-blur-[1px]"
            onClick={() => setHistoryOpen(false)}
          >
            <aside
              className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Riwayat Revisi
                  </h2>
                  <p className="text-[12px] text-slate-500">
                    {activeDoc.revisions.length} versi tersimpan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Tutup riwayat revisi"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="border-b border-slate-100 p-4 space-y-2 bg-slate-50/70">
                <label className="text-[12px] font-medium text-slate-700">
                  Simpan snapshot revisi baru
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="Contoh: Tambah rubrik diskusi kelompok"
                    className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-[13px] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNamedRevision}
                    className="h-9 shrink-0 rounded-lg bg-[#2563EB] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1D4ED8]"
                  >
                    Simpan
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {activeDoc.revisions.map((rev, idx) => (
                  <div key={rev.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-slate-900">
                        Versi {rev.version} · {rev.label}
                      </p>
                      <p className="mt-0.5 text-[12px] text-slate-500 tabular-nums">
                        {formatShortDate(rev.savedAt.slice(0, 10))} ·{' '}
                        {new Date(rev.savedAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {idx === 0 ? ' · Terbaru' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreRevision(rev.id)}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Pulihkan
                    </button>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}

        {previewOpen && (
          <RpmPreviewModal rpm={activeDoc} onClose={() => setPreviewOpen(false)} />
        )}
      </div>
    );
  }

  // --- Mode: RPM Library List ---
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            AI RPM Generator
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Buat, sunting dengan editor rich text &amp; tabel interaktif, kelola revisi, dan ekspor Rencana Pembelajaran Mendalam.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCpAtp}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Bank CP &amp; ATP
          </button>
          <button
            type="button"
            onClick={() => {
              setWizardCpId(undefined);
              setMode('wizard');
            }}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat RPM Baru
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul RPM, kelas, atau kode CP..."
          className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
        />
      </div>

      {/* Document cards */}
      {filteredRpms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            Belum ada dokumen RPM
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Mulai wizard 4 langkah untuk menyusun RPM mendalam sesuai data CP &amp; ATP tersimpan Anda.
          </p>
          <button
            type="button"
            onClick={() => setMode('wizard')}
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            Buat RPM Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredRpms.map((doc) => (
            <article
              key={doc.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
            >
              <div>
                <p className="text-[12px] text-slate-500 tabular-nums">
                  <span className="font-mono font-semibold text-blue-700">
                    {doc.input.cpCode}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{doc.input.className}</span>
                  <span aria-hidden="true"> · </span>
                  <span
                    className={
                      doc.status === 'Siap Cetak' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'
                    }
                  >
                    {doc.status}
                  </span>
                </p>
                <h2 className="mt-1.5 font-display text-[16px] font-semibold text-slate-900 leading-snug">
                  {doc.title}
                </h2>
                <p className="mt-1.5 text-[13px] text-slate-600 line-clamp-2">
                  {doc.input.topic} · Model {doc.input.model}
                </p>
                <p className="mt-2.5 text-[12px] text-slate-400 tabular-nums">
                  Diperbarui {formatShortDate(doc.updatedAt.slice(0, 10))} ·{' '}
                  {doc.revisions.length} revisi · {doc.content.stepsTable.length} tahap langkah
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDoc(doc);
                      setEditorTab('identitas');
                      setAutosaveState('saved');
                      setMode('editor');
                    }}
                    className="inline-flex h-8 items-center rounded-lg bg-[#0C192F] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1A2F54]"
                  >
                    Buka Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDoc(doc);
                      setPreviewOpen(true);
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {confirmDeleteId === doc.id ? (
                    <span className="inline-flex items-center gap-2 pr-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRpm(doc.id);
                          setConfirmDeleteId(null);
                        }}
                        className="text-xs font-semibold text-red-600 hover:text-red-700"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs font-medium text-slate-500 hover:text-slate-700"
                      >
                        Batal
                      </button>
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(doc)}
                        aria-label={`Duplikat ${doc.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(doc.id)}
                        aria-label={`Hapus ${doc.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {previewOpen && activeDoc && (
        <RpmPreviewModal rpm={activeDoc} onClose={() => setPreviewOpen(false)} />
      )}
    </div>
  );
}
