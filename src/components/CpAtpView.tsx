import { FormEvent, useMemo, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  BookOpen,
  Search,
  ArrowRight,
  X,
} from 'lucide-react';
import { AtpItem, CpItem, TeacherProfile } from '../types';
import { CLASS_LIST } from '../data/seed';
import { PHASE_OPTIONS } from '../data/rpmSeed';
import { generateId } from '../utils/helpers';

interface CpAtpViewProps {
  profile: TeacherProfile;
  cps: CpItem[];
  atps: AtpItem[];
  onSaveCp: (cp: CpItem) => void;
  onDeleteCp: (id: string) => void;
  onSaveAtp: (atp: AtpItem) => void;
  onDeleteAtp: (id: string) => void;
  onUseInRpm: (cpId: string) => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15';

export function CpAtpView({
  profile,
  cps,
  atps,
  onSaveCp,
  onDeleteCp,
  onSaveAtp,
  onDeleteAtp,
  onUseInRpm,
}: CpAtpViewProps) {
  const [search, setSearch] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<string>('Semua');
  const [selectedCpId, setSelectedCpId] = useState<string>(cps[0]?.id ?? '');

  // Inline modal states
  const [cpFormOpen, setCpFormOpen] = useState(false);
  const [editingCp, setEditingCp] = useState<CpItem | null>(null);
  const [atpFormOpen, setAtpFormOpen] = useState(false);
  const [editingAtp, setEditingAtp] = useState<AtpItem | null>(null);
  const [confirmDeleteCpId, setConfirmDeleteCpId] = useState<string | null>(null);
  const [confirmDeleteAtpId, setConfirmDeleteAtpId] = useState<string | null>(null);

  // CP form fields
  const [cpCode, setCpCode] = useState('');
  const [cpPhase, setCpPhase] = useState<string>(PHASE_OPTIONS[0]);
  const [cpElement, setCpElement] = useState('');
  const [cpDesc, setCpDesc] = useState('');

  // ATP form fields
  const [atpCode, setAtpCode] = useState('');
  const [atpClass, setAtpClass] = useState<string>(CLASS_LIST[0]);
  const [atpObjective, setAtpObjective] = useState('');
  const [atpIndicator, setAtpIndicator] = useState('');
  const [atpDuration, setAtpDuration] = useState('2 JP (90 menit)');

  const phases = ['Semua', ...PHASE_OPTIONS];

  const filteredCps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cps
      .filter((c) => (phaseFilter === 'Semua' ? true : c.phase === phaseFilter))
      .filter(
        (c) =>
          !q ||
          c.code.toLowerCase().includes(q) ||
          c.element.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
  }, [cps, phaseFilter, search]);

  const activeCp = cps.find((c) => c.id === selectedCpId) ?? filteredCps[0] ?? null;
  const linkedAtps = useMemo(
    () => (activeCp ? atps.filter((a) => a.cpId === activeCp.id) : []),
    [atps, activeCp]
  );

  const openNewCp = () => {
    setEditingCp(null);
    setCpCode(`CP-${profile.subject.slice(0, 3).toUpperCase()}-${cps.length + 1}`);
    setCpPhase(PHASE_OPTIONS[0]);
    setCpElement('');
    setCpDesc('');
    setCpFormOpen(true);
  };

  const openEditCp = (cp: CpItem) => {
    setEditingCp(cp);
    setCpCode(cp.code);
    setCpPhase(cp.phase);
    setCpElement(cp.element);
    setCpDesc(cp.description);
    setCpFormOpen(true);
  };

  const submitCp = (e: FormEvent) => {
    e.preventDefault();
    if (!cpCode.trim() || !cpDesc.trim()) return;
    const saved: CpItem = {
      id: editingCp?.id ?? generateId('cp'),
      code: cpCode.trim(),
      phase: cpPhase,
      subject: profile.subject,
      element: cpElement.trim() || 'Elemen Umum',
      description: cpDesc.trim(),
      updatedAt: new Date().toISOString(),
    };
    onSaveCp(saved);
    setSelectedCpId(saved.id);
    setCpFormOpen(false);
  };

  const openNewAtp = () => {
    if (!activeCp) return;
    setEditingAtp(null);
    setAtpCode(`ATP.${linkedAtps.length + 1}`);
    setAtpClass(
      activeCp.phase.includes('XI')
        ? 'XI IPA 2'
        : activeCp.phase.includes('XII')
        ? 'XII IPA 1'
        : 'X IPA 1'
    );
    setAtpObjective('');
    setAtpIndicator('');
    setAtpDuration('2 JP (90 menit)');
    setAtpFormOpen(true);
  };

  const openEditAtp = (atp: AtpItem) => {
    setEditingAtp(atp);
    setAtpCode(atp.code);
    setAtpClass(atp.className);
    setAtpObjective(atp.objective);
    setAtpIndicator(atp.indicator);
    setAtpDuration(atp.durationJP);
    setAtpFormOpen(true);
  };

  const submitAtp = (e: FormEvent) => {
    e.preventDefault();
    if (!activeCp || !atpObjective.trim()) return;
    onSaveAtp({
      id: editingAtp?.id ?? generateId('atp'),
      cpId: activeCp.id,
      code: atpCode.trim() || `ATP.${linkedAtps.length + 1}`,
      className: atpClass,
      objective: atpObjective.trim(),
      indicator: atpIndicator.trim() || '-',
      durationJP: atpDuration.trim() || '2 JP (90 menit)',
    });
    setAtpFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Bank CP &amp; ATP
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Simpan Capaian Pembelajaran dan Alur Tujuan Pembelajaran agar dapat langsung dipilih saat menyusun RPM dengan AI.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewCp}
          className="self-start sm:self-center inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah CP
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-200/70 p-1">
          {phases.map((phase) => (
            <button
              key={phase}
              type="button"
              onClick={() => setPhaseFilter(phase)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                phaseFilter === phase
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {phase}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau elemen CP..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
        </div>
      </div>

      {/* Two-pane library */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* CP list */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {filteredCps.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">Belum ada CP yang sesuai filter.</p>
              <button
                type="button"
                onClick={openNewCp}
                className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                + Tambah Capaian Pembelajaran
              </button>
            </div>
          ) : (
            filteredCps.map((cp) => {
              const count = atps.filter((a) => a.cpId === cp.id).length;
              const isSelected = activeCp?.id === cp.id;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => setSelectedCpId(cp.id)}
                  className={`block w-full p-4 text-left transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[12px] font-semibold text-blue-700">
                      {cp.code}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {count} ATP
                    </span>
                  </div>
                  <p className="mt-1 font-display text-[14px] font-semibold text-slate-900">
                    {cp.element}
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500">
                    {cp.phase} · {cp.subject}
                  </p>
                  <p className="mt-2 line-clamp-2 text-[12.5px] text-slate-600 leading-relaxed">
                    {cp.description}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Selected CP detail + linked ATPs */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 bg-white">
          {!activeCp ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Pilih salah satu Capaian Pembelajaran di sebelah kiri untuk melihat detail ATP.
            </div>
          ) : (
            <>
              <div className="p-5 sm:p-6 border-b border-slate-100">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[12px] font-semibold text-blue-700">
                      {activeCp.code} · {activeCp.phase}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                      {activeCp.element}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditCp(activeCp)}
                      aria-label="Ubah CP"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    {confirmDeleteCpId === activeCp.id ? (
                      <div className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1">
                        <span className="text-[11px] font-medium text-red-700 mr-1">Hapus CP &amp; ATP?</span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCp(activeCp.id);
                            setConfirmDeleteCpId(null);
                          }}
                          className="rounded px-2 py-0.5 text-[11px] font-semibold bg-red-600 text-white hover:bg-red-700"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCpId(null)}
                          className="rounded px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-white"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCpId(activeCp.id)}
                        aria-label="Hapus CP"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-[13.5px] text-slate-700 leading-relaxed">
                  {activeCp.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUseInRpm(activeCp.id)}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0C192F] px-3.5 text-[13px] font-medium text-white hover:bg-[#1A2F54] transition-colors"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    Gunakan di AI RPM Generator
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={openNewAtp}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah ATP
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between pb-3">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Alur Tujuan Pembelajaran (ATP) Terkait
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {linkedAtps.length} butir
                  </span>
                </div>

                {linkedAtps.length === 0 ? (
                  <p className="py-6 text-sm text-slate-500">
                    Belum ada ATP untuk CP ini. Klik &ldquo;Tambah ATP&rdquo; untuk melengkapi.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {linkedAtps.map((atp) => (
                      <div key={atp.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] text-slate-500 tabular-nums">
                            <span className="font-mono font-semibold text-slate-900">
                              {atp.code}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{atp.className}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{atp.durationJP}</span>
                          </p>
                          <p className="mt-1 text-[13.5px] font-medium text-slate-900 leading-snug">
                            {atp.objective}
                          </p>
                          <p className="mt-1 text-[12.5px] text-slate-500 leading-relaxed">
                            Indikator: {atp.indicator}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditAtp(atp)}
                            aria-label={`Ubah ${atp.code}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {confirmDeleteAtpId === atp.id ? (
                            <div className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteAtp(atp.id);
                                  setConfirmDeleteAtpId(null);
                                }}
                                className="rounded px-1.5 py-0.5 text-[11px] font-semibold bg-red-600 text-white hover:bg-red-700"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAtpId(null)}
                                className="rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-white"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAtpId(atp.id)}
                              aria-label={`Hapus ${atp.code}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal CP */}
      {cpFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081121]/55 backdrop-blur-[2px]"
          onClick={() => setCpFormOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {editingCp ? 'Ubah Capaian Pembelajaran' : 'Tambah Capaian Pembelajaran (CP)'}
              </h2>
              <button
                type="button"
                onClick={() => setCpFormOpen(false)}
                aria-label="Tutup modal CP"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitCp} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[13px] font-medium text-slate-700">Kode CP</label>
                  <input
                    required
                    value={cpCode}
                    onChange={(e) => setCpCode(e.target.value)}
                    placeholder="CP-MTK-E2"
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[13px] font-medium text-slate-700">Fase</label>
                  <select
                    value={cpPhase}
                    onChange={(e) => setCpPhase(e.target.value)}
                    className={inputCls}
                  >
                    {PHASE_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[13px] font-medium text-slate-700">Elemen</label>
                <input
                  required
                  value={cpElement}
                  onChange={(e) => setCpElement(e.target.value)}
                  placeholder="Contoh: Geometri / Aljabar dan Fungsi"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[13px] font-medium text-slate-700">Rumusan Lengkap CP</label>
                <textarea
                  required
                  rows={4}
                  value={cpDesc}
                  onChange={(e) => setCpDesc(e.target.value)}
                  placeholder="Tuliskan rumusan capaian pembelajaran sesuai Kurikulum Merdeka..."
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCpFormOpen(false)}
                  className="h-9 rounded-lg border border-slate-200 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
                >
                  Simpan CP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal ATP */}
      {atpFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081121]/55 backdrop-blur-[2px]"
          onClick={() => setAtpFormOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {editingAtp ? 'Ubah ATP' : 'Tambah Alur Tujuan Pembelajaran (ATP)'}
              </h2>
              <button
                type="button"
                onClick={() => setAtpFormOpen(false)}
                aria-label="Tutup modal ATP"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitAtp} className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[13px] font-medium text-slate-700">Kode ATP</label>
                  <input
                    required
                    value={atpCode}
                    onChange={(e) => setAtpCode(e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[13px] font-medium text-slate-700">Kelas</label>
                  <select
                    value={atpClass}
                    onChange={(e) => setAtpClass(e.target.value)}
                    className={inputCls}
                  >
                    {CLASS_LIST.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[13px] font-medium text-slate-700">Alokasi</label>
                  <input
                    value={atpDuration}
                    onChange={(e) => setAtpDuration(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[13px] font-medium text-slate-700">Tujuan Pembelajaran</label>
                <textarea
                  required
                  rows={3}
                  value={atpObjective}
                  onChange={(e) => setAtpObjective(e.target.value)}
                  placeholder="Peserta didik mampu..."
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[13px] font-medium text-slate-700">Indikator Ketercapaian</label>
                <textarea
                  rows={2}
                  value={atpIndicator}
                  onChange={(e) => setAtpIndicator(e.target.value)}
                  placeholder="Kriteria bukti ketercapaian yang dapat diamati..."
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAtpFormOpen(false)}
                  className="h-9 rounded-lg border border-slate-200 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
                >
                  Simpan ATP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
