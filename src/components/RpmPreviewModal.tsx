import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Printer,
  FileText,
  FileDown,
  Loader2,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { RpmDocument } from '../types';
import { formatIndonesianDate } from '../utils/helpers';
import { SafeRichHtml } from '../utils/safeHtml';
import {
  ExportFontFamily,
  ExportSettings,
  FONT_CSS_STACKS,
  MARGIN_PRESETS,
  Orientation,
  PAPER_DIMENSIONS_MM,
  PageNumberPosition,
  PaperSize,
  createDefaultExportSettings,
  exportRpmToDocx,
  exportRpmToPdf,
  getPageSizeMm,
} from '../utils/documentExport';

interface RpmPreviewModalProps {
  rpm: RpmDocument;
  onClose: () => void;
}

// Atomic flow items measured & paginated into exact physical A4/F4 pages
type FlowUnit =
  | { id: string; kind: 'letterhead' }
  | { id: string; kind: 'section-heading'; text: string; keepWithNext: true }
  | { id: string; kind: 'sub-heading'; text: string; keepWithNext: true }
  | { id: string; kind: 'identity-table' }
  | { id: string; kind: 'rich'; html: string }
  | { id: string; kind: 'paragraph'; label?: string; text: string }
  | { id: string; kind: 'atp-list' }
  | {
      id: string;
      kind: 'table-row';
      tableKey: string;
      headers: string[];
      colWidths: string[];
      row: string[];
      rowIndex: number;
    }
  | { id: string; kind: 'signature' };

type PageChunk =
  | FlowUnit
  | {
      id: string;
      kind: 'table-group';
      tableKey: string;
      headers: string[];
      colWidths: string[];
      rows: Array<{ row: string[]; rowIndex: number }>;
    };

const MM_TO_PX = 96 / 25.4;

function buildFlowUnits(rpm: RpmDocument, showSignature: boolean): FlowUnit[] {
  const { input, content } = rpm;
  const units: FlowUnit[] = [
    { id: 'letterhead', kind: 'letterhead' },
    { id: 'h-a', kind: 'section-heading', text: 'A. Identitas Pembelajaran', keepWithNext: true },
    { id: 'id-table', kind: 'identity-table' },
    { id: 'h-b', kind: 'section-heading', text: 'B. Identifikasi & Kesiapan Peserta Didik', keepWithNext: true },
    { id: 'sh-b1', kind: 'sub-heading', text: 'Kesiapan Peserta Didik', keepWithNext: true },
    { id: 'b-ready', kind: 'rich', html: content.studentReadinessHtml },
    { id: 'sh-b2', kind: 'sub-heading', text: 'Konteks & Relevansi Materi', keepWithNext: true },
    { id: 'b-ctx', kind: 'rich', html: content.materialContextHtml },
    {
      id: 'b-dim',
      kind: 'paragraph',
      label: 'Dimensi Profil Lulusan: ',
      text: input.graduateDimensions.join(' · '),
    },
    { id: 'h-c', kind: 'section-heading', text: 'C. Desain Pembelajaran', keepWithNext: true },
    {
      id: 'c-cp',
      kind: 'paragraph',
      label: `Capaian Pembelajaran (${input.cpCode} — ${input.cpElement}): `,
      text: input.cpDescription,
    },
    { id: 'sh-c-atp', kind: 'sub-heading', text: 'Alur Tujuan Pembelajaran (ATP) Terkait', keepWithNext: true },
    { id: 'c-atp', kind: 'atp-list' },
    {
      id: 'c-model',
      kind: 'paragraph',
      label: 'Model Pembelajaran: ',
      text: `${input.model}  |  Kemitraan: ${input.partnership || '-'}`,
    },
    { id: 'sh-c-lintas', kind: 'sub-heading', text: 'Lintas Disiplin Ilmu', keepWithNext: true },
    { id: 'c-lintas', kind: 'rich', html: content.crossDisciplineHtml },
    { id: 'sh-c-ringkas', kind: 'sub-heading', text: 'Ringkasan Desain Pembelajaran', keepWithNext: true },
    { id: 'c-ringkas', kind: 'rich', html: content.learningDesignSummaryHtml },
    { id: 'h-d', kind: 'section-heading', text: 'D. Pengalaman Belajar', keepWithNext: true },
    { id: 'sh-d1', kind: 'sub-heading', text: '1. Memahami', keepWithNext: true },
    { id: 'd1', kind: 'rich', html: content.understandingHtml },
    { id: 'sh-d2', kind: 'sub-heading', text: '2. Mengaplikasi', keepWithNext: true },
    { id: 'd2', kind: 'rich', html: content.applyingHtml },
    { id: 'sh-d3', kind: 'sub-heading', text: '3. Merefleksi', keepWithNext: true },
    { id: 'd3', kind: 'rich', html: content.reflectingHtml },
    { id: 'h-e', kind: 'section-heading', text: 'E. Skenario Langkah Pembelajaran', keepWithNext: true },
    ...content.stepsTable.map((r, idx) => ({
      id: `step-${idx}`,
      kind: 'table-row' as const,
      tableKey: 'steps',
      headers: ['Tahap', 'Alokasi', 'Prinsip', 'Aktivitas Guru', 'Aktivitas Peserta Didik'],
      colWidths: ['15%', '11%', '14%', '30%', '30%'],
      row: [r.stage, r.duration, r.principle, r.teacherActivity, r.studentActivity],
      rowIndex: idx,
    })),
    { id: 'h-f', kind: 'section-heading', text: 'F. Asesmen & Rubrik Penilaian', keepWithNext: true },
    ...content.assessmentTable.map((r, idx) => ({
      id: `assess-${idx}`,
      kind: 'table-row' as const,
      tableKey: 'assessment',
      headers: ['Jenis', 'Teknik & Instrumen', 'Indikator', 'Mahir (4)', 'Cukup (3)', 'Perlu Bimbingan'],
      colWidths: ['14%', '15%', '18%', '18%', '18%', '17%'],
      row: [r.assessmentType, r.technique, r.indicator, r.proficient, r.developing, r.needsGuidance],
      rowIndex: idx,
    })),
    { id: 'h-g', kind: 'section-heading', text: 'G. Sumber Belajar & Media', keepWithNext: true },
    ...content.resourcesTable.map((r, idx) => ({
      id: `res-${idx}`,
      kind: 'table-row' as const,
      tableKey: 'resources',
      headers: ['Komponen', 'Judul / Media', 'Cara Pemanfaatan', 'Keterangan'],
      colWidths: ['20%', '28%', '30%', '22%'],
      row: [r.category, r.title, r.usage, r.notes],
      rowIndex: idx,
    })),
    { id: 'h-h', kind: 'section-heading', text: 'H. Diferensiasi, Remedial & Pengayaan', keepWithNext: true },
    { id: 'h-body', kind: 'rich', html: content.differentiationHtml },
    { id: 'h-i', kind: 'section-heading', text: 'I. Lampiran LKPD Kontekstual', keepWithNext: true },
    { id: 'i-body', kind: 'rich', html: content.worksheetHtml },
  ];

  if (showSignature) {
    units.push({ id: 'signature', kind: 'signature' });
  }
  return units;
}

function groupTableRows(units: FlowUnit[]): PageChunk[] {
  const chunks: PageChunk[] = [];
  for (const unit of units) {
    if (unit.kind === 'table-row') {
      const prev = chunks[chunks.length - 1];
      if (prev && prev.kind === 'table-group' && prev.tableKey === unit.tableKey) {
        prev.rows.push({ row: unit.row, rowIndex: unit.rowIndex });
      } else {
        chunks.push({
          id: `${unit.tableKey}-${unit.rowIndex}`,
          kind: 'table-group',
          tableKey: unit.tableKey,
          headers: unit.headers,
          colWidths: unit.colWidths,
          rows: [{ row: unit.row, rowIndex: unit.rowIndex }],
        });
      }
    } else {
      chunks.push(unit);
    }
  }
  return chunks;
}

export function RpmPreviewModal({ rpm, onClose }: RpmPreviewModalProps) {
  const [settings, setSettings] = useState<ExportSettings>(() =>
    createDefaultExportSettings(rpm)
  );
  const [panelOpen, setPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [zoom, setZoom] = useState(0.76);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [pages, setPages] = useState<PageChunk[][]>([]);
  const measureRef = useRef<HTMLDivElement>(null);

  const pageMm = useMemo(
    () => getPageSizeMm(settings.paperSize, settings.orientation),
    [settings.paperSize, settings.orientation]
  );

  const units = useMemo(
    () => buildFlowUnits(rpm, settings.showSignature),
    [rpm, settings.showSignature]
  );

  // Dynamic @page stylesheet so browser print matches preview 1:1
  useEffect(() => {
    const styleId = 'guru-smart-dynamic-page-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      @media print {
        @page {
          size: ${pageMm.width}mm ${pageMm.height}mm;
          margin: 0mm;
        }
        body.printing-rpm-preview > *:not(#rpm-print-root) {
          display: none !important;
        }
        body {
          background: #ffffff !important;
          margin: 0 !important;
          padding: 0 !important;
        }
      }
    `;
    document.body.classList.add('printing-rpm-preview');
    return () => {
      document.body.classList.remove('printing-rpm-preview');
      styleEl?.remove();
    };
  }, [pageMm.width, pageMm.height]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Measure real heights offscreen & paginate cleanly with repeated table headers
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const container = measureRef.current;
      if (!container) return;

      const headerZonePx = settings.showHeader ? 26 : 0;
      const footerZonePx = settings.showFooter || settings.showPageNumbers ? 30 : 0;
      const usableHeightPx =
        (pageMm.height - settings.margins.top - settings.margins.bottom) * MM_TO_PX -
        headerZonePx -
        footerZonePx -
        8;

      const tableHeaderHeights: Record<string, number> = {};
      container.querySelectorAll<HTMLElement>('[data-measure-thead]').forEach((el) => {
        const key = el.dataset.measureThead ?? '';
        tableHeaderHeights[key] = el.getBoundingClientRect().height + 2;
      });

      const unitHeights: Record<string, number> = {};
      container.querySelectorAll<HTMLElement>('[data-measure-id]').forEach((el) => {
        const id = el.dataset.measureId ?? '';
        const cs = window.getComputedStyle(el);
        const mt = parseFloat(cs.marginTop) || 0;
        const mb = parseFloat(cs.marginBottom) || 0;
        unitHeights[id] = el.getBoundingClientRect().height + mt + mb;
      });

      const resultPages: FlowUnit[][] = [];
      let currentPage: FlowUnit[] = [];
      let usedH = 0;
      let activeTableKey: string | null = null;

      const startNewPage = () => {
        if (currentPage.length > 0) resultPages.push(currentPage);
        currentPage = [];
        usedH = 0;
        activeTableKey = null;
      };

      for (let i = 0; i < units.length; i += 1) {
        const unit = units[i];
        const h = unitHeights[unit.id] ?? 32;

        // Smart orphan prevention: keep heading with its immediate next block (or first table row)
        if (unit.kind === 'section-heading' || unit.kind === 'sub-heading') {
          const next = units[i + 1];
          const nextH = next ? unitHeights[next.id] ?? 32 : 0;
          const extraHeadH =
            next?.kind === 'table-row' ? tableHeaderHeights[next.tableKey] ?? 30 : 0;
          if (currentPage.length > 0 && usedH + h + Math.min(nextH + extraHeadH, 130) > usableHeightPx) {
            startNewPage();
          }
          currentPage.push(unit);
          usedH += h;
          activeTableKey = null;
          continue;
        }

        if (unit.kind === 'table-row') {
          const isContinuingSameTable = activeTableKey === unit.tableKey;
          const neededHeadH = isContinuingSameTable ? 0 : tableHeaderHeights[unit.tableKey] ?? 30;
          if (currentPage.length > 0 && usedH + neededHeadH + h > usableHeightPx) {
            startNewPage();
            const headAfterBreak = tableHeaderHeights[unit.tableKey] ?? 30;
            currentPage.push(unit);
            usedH += headAfterBreak + h;
            activeTableKey = unit.tableKey;
          } else {
            currentPage.push(unit);
            usedH += neededHeadH + h;
            activeTableKey = unit.tableKey;
          }
          continue;
        }

        if (currentPage.length > 0 && usedH + h > usableHeightPx) {
          startNewPage();
        }
        currentPage.push(unit);
        usedH += h;
        activeTableKey = null;
      }

      if (currentPage.length > 0) resultPages.push(currentPage);
      setPages(resultPages.map(groupTableRows));
    });

    return () => cancelAnimationFrame(raf);
  }, [units, pageMm, settings]);

  const handleDownloadDocx = async () => {
    setExportingDocx(true);
    setExportError(null);
    try {
      await exportRpmToDocx(rpm, settings);
    } catch {
      setExportError('Gagal membuat berkas DOCX. Silakan coba kembali.');
    } finally {
      setExportingDocx(false);
    }
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    setExportError(null);
    try {
      await exportRpmToPdf(rpm, settings);
    } catch {
      setExportError('Gagal membuat berkas PDF. Silakan coba kembali.');
    } finally {
      setExportingPdf(false);
    }
  };

  const updateMargin = (side: keyof ExportSettings['margins'], raw: string) => {
    const val = Math.max(5, Math.min(40, Number(raw) || 5));
    setSettings((s) => ({ ...s, margins: { ...s.margins, [side]: val } }));
  };

  const { input } = rpm;
  const contentWidthMm = pageMm.width - settings.margins.left - settings.margins.right;
  const fontStack = FONT_CSS_STACKS[settings.fontFamily];

  const renderUnit = (unit: FlowUnit | PageChunk) => {
    if (unit.kind === 'letterhead') {
      return (
        <header
          style={{
            textAlign: 'center',
            borderBottom: '2px solid #0C192F',
            paddingBottom: '10px',
            marginBottom: '14px',
          }}
        >
          <p
            style={{
              fontSize: `${settings.fontSize}pt`,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#475569',
              margin: 0,
            }}
          >
            {input.school}
          </p>
          <h1
            style={{
              fontSize: `${settings.fontSize + 5.5}pt`,
              fontWeight: 700,
              color: '#0C192F',
              margin: '4px 0 3px',
              lineHeight: 1.2,
            }}
          >
            Rencana Pembelajaran Mendalam (RPM)
          </h1>
          <p style={{ fontSize: `${settings.fontSize + 0.5}pt`, color: '#334155', margin: 0 }}>
            {rpm.title}
          </p>
        </header>
      );
    }

    if (unit.kind === 'section-heading') {
      return (
        <h2
          style={{
            fontSize: `${settings.fontSize + 1.5}pt`,
            fontWeight: 700,
            color: '#0C192F',
            borderBottom: '1.5px solid #0C192F',
            paddingBottom: '3px',
            marginTop: '14px',
            marginBottom: '8px',
          }}
        >
          {unit.text}
        </h2>
      );
    }

    if (unit.kind === 'sub-heading') {
      return (
        <h3
          style={{
            fontSize: `${settings.fontSize + 0.3}pt`,
            fontWeight: 700,
            color: '#1D4ED8',
            marginTop: '9px',
            marginBottom: '4px',
          }}
        >
          {unit.text}
        </h3>
      );
    }

    if (unit.kind === 'identity-table') {
      const fs = `${Math.max(8, settings.fontSize - 1)}pt`;
      const cellStyle = { border: '1px solid #CBD5E1', padding: '5px 8px', verticalAlign: 'top' as const };
      const labelStyle = { ...cellStyle, background: '#F8FAFC', fontWeight: 700, color: '#475569' };
      return (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs, marginBottom: '6px' }}>
          <tbody>
            <tr>
              <td style={{ ...labelStyle, width: '21%' }}>Guru Pengampu</td>
              <td style={{ ...cellStyle, width: '29%', color: '#0F172A' }}>{input.teacherName}</td>
              <td style={{ ...labelStyle, width: '21%' }}>Mata Pelajaran</td>
              <td style={{ ...cellStyle, width: '29%', color: '#0F172A' }}>{input.subject}</td>
            </tr>
            <tr>
              <td style={labelStyle}>NIP</td>
              <td style={cellStyle}>{input.teacherNip || '-'}</td>
              <td style={labelStyle}>Kelas / Fase</td>
              <td style={cellStyle}>{input.className} ({input.phase})</td>
            </tr>
            <tr>
              <td style={labelStyle}>Semester</td>
              <td style={cellStyle}>{input.semester}</td>
              <td style={labelStyle}>Alokasi Waktu</td>
              <td style={cellStyle}>{input.durationJP} ({input.meetingCount} pert.)</td>
            </tr>
            <tr>
              <td style={labelStyle}>Topik Materi</td>
              <td style={cellStyle}>{input.topic}</td>
              <td style={labelStyle}>Tanggal</td>
              <td style={cellStyle}>{formatIndonesianDate(input.lessonDate)}</td>
            </tr>
          </tbody>
        </table>
      );
    }

    if (unit.kind === 'rich') {
      return (
        <div style={{ fontSize: `${settings.fontSize}pt`, marginBottom: '6px', lineHeight: 1.5 }}>
          <SafeRichHtml html={unit.html} className="!text-[inherit]" />
        </div>
      );
    }

    if (unit.kind === 'paragraph') {
      return (
        <p
          style={{
            fontSize: `${settings.fontSize}pt`,
            color: '#1E293B',
            lineHeight: 1.5,
            marginBottom: '6px',
            marginTop: '2px',
          }}
        >
          {unit.label && <strong style={{ color: '#0F172A' }}>{unit.label}</strong>}
          {unit.text}
        </p>
      );
    }

    if (unit.kind === 'atp-list') {
      return (
        <ul
          style={{
            fontSize: `${settings.fontSize}pt`,
            color: '#1E293B',
            paddingLeft: '18px',
            margin: '0 0 8px',
            listStyleType: 'disc',
            lineHeight: 1.48,
          }}
        >
          {input.atpSnapshots.map((a) => (
            <li key={a.code} style={{ marginBottom: '4px' }}>
              <strong style={{ color: '#0F172A' }}>{a.code}:</strong> {a.objective}{' '}
              <em style={{ color: '#475569' }}>(Indikator: {a.indicator})</em>
            </li>
          ))}
        </ul>
      );
    }

    if (unit.kind === 'table-group') {
      const tfs = `${Math.max(7.2, settings.fontSize - 1.5)}pt`;
      return (
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: tfs,
            marginBottom: '8px',
            tableLayout: 'fixed',
          }}
        >
          <thead>
            <tr>
              {unit.headers.map((h, idx) => (
                <th
                  key={h}
                  style={{
                    width: unit.colWidths[idx],
                    border: '1px solid #94A3B8',
                    background: '#EEF2F7',
                    color: '#0C192F',
                    fontWeight: 700,
                    textAlign: 'left',
                    padding: '5px 6px',
                    verticalAlign: 'top',
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {unit.rows.map(({ row, rowIndex }) => (
              <tr
                key={rowIndex}
                style={{
                  background: rowIndex % 2 === 1 ? '#F8FAFC' : '#FFFFFF',
                  breakInside: 'avoid',
                }}
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    style={{
                      border: '1px solid #94A3B8',
                      padding: '5px 6px',
                      verticalAlign: 'top',
                      lineHeight: 1.42,
                      fontWeight: cIdx === 0 ? 600 : 400,
                      color: cIdx === 0 ? '#0F172A' : '#1E293B',
                      wordBreak: 'break-word',
                    }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (unit.kind === 'signature') {
      return (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '28px',
            marginTop: '24px',
            fontSize: `${Math.max(8.5, settings.fontSize - 0.5)}pt`,
            textAlign: 'center',
            color: '#334155',
            breakInside: 'avoid',
          }}
        >
          <div>
            <p style={{ margin: 0 }}>Mengetahui,</p>
            <p style={{ margin: '2px 0 0' }}>Kepala {input.school}</p>
            <div style={{ height: '56px' }} />
            <p style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>
              ( ........................................ )
            </p>
            <p style={{ margin: '2px 0 0', fontSize: `${Math.max(7.5, settings.fontSize - 1.2)}pt`, color: '#475569' }}>
              NIP. ........................................
            </p>
          </div>
          <div>
            <p style={{ margin: 0 }}>{formatIndonesianDate(input.lessonDate, false)}</p>
            <p style={{ margin: '2px 0 0' }}>Guru Mata Pelajaran</p>
            <div style={{ height: '56px' }} />
            <p style={{ margin: 0, fontWeight: 700, color: '#0F172A', textDecoration: 'underline' }}>
              {input.teacherName}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: `${Math.max(7.5, settings.fontSize - 1.2)}pt`, color: '#475569' }}>
              NIP. {input.teacherNip || '-'}
            </p>
          </div>
        </div>
      );
    }

    return null;
  };

  const modalContent = (
    <div
      id="rpm-print-root"
      className="fixed inset-0 z-50 flex flex-col bg-[#081121]/80 backdrop-blur-xs print:static print:bg-white print:block"
      role="dialog"
      aria-modal="true"
      aria-label="Preview dan Pengaturan Ekspor Dokumen RPM"
    >
      {/* Top toolbar (hidden on print) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0C192F] px-4 sm:px-5 py-3 text-white print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
              panelOpen
                ? 'border-blue-400/50 bg-blue-500/20 text-blue-100'
                : 'border-white/20 text-slate-200 hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Pengaturan Halaman
          </button>
          <div className="min-w-0 hidden sm:block">
            <p className="font-display text-[13.5px] font-semibold truncate">
              {rpm.title}
            </p>
            <p className="text-[11.5px] text-slate-300 tabular-nums">
              {PAPER_DIMENSIONS_MM[settings.paperSize].label} ·{' '}
              {settings.orientation === 'portrait' ? 'Portrait' : 'Landscape'} ·{' '}
              {pages.length} halaman
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Zoom control */}
          <div className="hidden md:flex items-center gap-1 rounded-lg bg-white/10 px-1 py-1 mr-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
              aria-label="Perkecil preview"
              className="flex h-7 w-7 items-center justify-center rounded text-slate-200 hover:bg-white/10"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-center font-mono text-[11px] tabular-nums text-white">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.1, Number((z + 0.1).toFixed(2))))}
              aria-label="Perbesar preview"
              className="flex h-7 w-7 items-center justify-center rounded text-slate-200 hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={exportingDocx}
            onClick={handleDownloadDocx}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-[12.5px] font-medium text-white hover:bg-white/15 disabled:opacity-60 whitespace-nowrap"
          >
            {exportingDocx ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" aria-hidden="true" />
            )}
            Unduh DOCX
          </button>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleDownloadPdf}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
          >
            {exportingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4" aria-hidden="true" />
            )}
            Unduh PDF
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-[12.5px] font-medium text-white hover:bg-white/15 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup preview"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {exportError && (
        <div className="bg-red-600 px-5 py-2 text-[13px] font-medium text-white print:hidden">
          {exportError}
        </div>
      )}

      {/* Body split: settings sidebar + paginated preview stage */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden print:block print:overflow-visible">
        {/* Settings panel */}
        {panelOpen && (
          <aside className="absolute sm:static inset-y-0 left-0 z-20 w-[285px] sm:w-[300px] shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-4 space-y-5 text-slate-800 shadow-2xl sm:shadow-none print:hidden">
            {/* Paper Size */}
            <div className="space-y-2">
              <p className="font-display text-[12px] font-semibold text-slate-700">
                Ukuran Kertas
              </p>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                {(['A4', 'F4'] as PaperSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, paperSize: size }))}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      settings.paperSize === size
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {size} ({PAPER_DIMENSIONS_MM[size].width}×{PAPER_DIMENSIONS_MM[size].height})
                  </button>
                ))}
              </div>
            </div>

            {/* Orientation */}
            <div className="space-y-2">
              <p className="font-display text-[12px] font-semibold text-slate-700">
                Orientasi Halaman
              </p>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                {(['portrait', 'landscape'] as Orientation[]).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => {
                      setSettings((s) => ({ ...s, orientation: ori }));
                      setZoom(ori === 'landscape' ? 0.62 : 0.76);
                    }}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      settings.orientation === ori
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ori === 'portrait' ? 'Portrait' : 'Landscape'}
                  </button>
                ))}
              </div>
            </div>

            {/* Margins */}
            <div className="space-y-2">
              <p className="font-display text-[12px] font-semibold text-slate-700">
                Margin Halaman (mm)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {MARGIN_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({ ...s, margins: { ...preset.margins } }))
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {([
                  ['top', 'Atas'],
                  ['right', 'Kanan'],
                  ['bottom', 'Bawah'],
                  ['left', 'Kiri'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="space-y-1 text-[11px] text-slate-500">
                    <span>{label}</span>
                    <input
                      type="number"
                      min={5}
                      max={40}
                      value={settings.margins[key]}
                      onChange={(e) => updateMargin(key, e.target.value)}
                      className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 px-2 font-mono text-[12px] text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Font settings */}
            <div className="space-y-2">
              <p className="font-display text-[12px] font-semibold text-slate-700">
                Font &amp; Ukuran Teks
              </p>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={settings.fontFamily}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      fontFamily: e.target.value as ExportFontFamily,
                    }))
                  }
                  className="col-span-2 h-8 rounded-md border border-slate-200 bg-slate-50 px-2 text-[12px] text-slate-900"
                >
                  <option value="Calibri">Calibri</option>
                  <option value="Arial">Arial</option>
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Georgia">Georgia</option>
                </select>
                <select
                  value={settings.fontSize}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      fontSize: Number(e.target.value) as 9 | 10 | 11 | 12,
                    }))
                  }
                  className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2 font-mono text-[12px] text-slate-900"
                >
                  <option value={9}>9 pt</option>
                  <option value={10}>10 pt</option>
                  <option value={11}>11 pt</option>
                  <option value={12}>12 pt</option>
                </select>
              </div>
            </div>

            {/* Header / Footer / Page Number */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="flex items-center justify-between text-[12px] font-medium text-slate-700 cursor-pointer">
                <span>Tampilkan Header</span>
                <input
                  type="checkbox"
                  checked={settings.showHeader}
                  onChange={(e) => setSettings((s) => ({ ...s, showHeader: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>
              {settings.showHeader && (
                <input
                  type="text"
                  value={settings.headerText}
                  onChange={(e) => setSettings((s) => ({ ...s, headerText: e.target.value }))}
                  className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[12px] text-slate-800"
                />
              )}

              <label className="flex items-center justify-between text-[12px] font-medium text-slate-700 cursor-pointer">
                <span>Tampilkan Footer</span>
                <input
                  type="checkbox"
                  checked={settings.showFooter}
                  onChange={(e) => setSettings((s) => ({ ...s, showFooter: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>
              {settings.showFooter && (
                <input
                  type="text"
                  value={settings.footerText}
                  onChange={(e) => setSettings((s) => ({ ...s, footerText: e.target.value }))}
                  className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[12px] text-slate-800"
                />
              )}

              <label className="flex items-center justify-between text-[12px] font-medium text-slate-700 cursor-pointer">
                <span>Nomor Halaman</span>
                <input
                  type="checkbox"
                  checked={settings.showPageNumbers}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, showPageNumbers: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>
              {settings.showPageNumbers && (
                <div className="grid grid-cols-3 gap-1 rounded-md bg-slate-100 p-1">
                  {(['left', 'center', 'right'] as PageNumberPosition[]).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, pageNumberPosition: pos }))}
                      className={`rounded py-1 text-[11px] font-medium ${
                        settings.pageNumberPosition === pos
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {pos === 'left' ? 'Kiri' : pos === 'center' ? 'Tengah' : 'Kanan'}
                    </button>
                  ))}
                </div>
              )}

              <label className="flex items-center justify-between text-[12px] font-medium text-slate-700 cursor-pointer pt-1">
                <span>Blok Tanda Tangan</span>
                <input
                  type="checkbox"
                  checked={settings.showSignature}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, showSignature: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>
            </div>
          </aside>
        )}

        {/* Paginated preview sheets */}
        <div className="flex-1 overflow-auto bg-[#1E293B] p-6 sm:p-8 print:bg-white print:p-0 print:overflow-visible">
          <div className="flex flex-col items-center gap-6 print:block print:gap-0">
            {pages.map((pageChunks, pIdx) => (
              <div
                key={`page-wrap-${pIdx}`}
                className="relative print:transform-none print:m-0"
                style={{
                  width: `${pageMm.width * zoom}mm`,
                  height: `${pageMm.height * zoom}mm`,
                }}
              >
                <article
                  className="export-page-sheet bg-white text-slate-800 shadow-2xl print:shadow-none flex flex-col justify-between overflow-hidden"
                  style={{
                    width: `${pageMm.width}mm`,
                    height: `${pageMm.height}mm`,
                    paddingTop: `${settings.margins.top}mm`,
                    paddingRight: `${settings.margins.right}mm`,
                    paddingBottom: `${settings.margins.bottom}mm`,
                    paddingLeft: `${settings.margins.left}mm`,
                    fontFamily: fontStack,
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top left',
                    pageBreakAfter: pIdx < pages.length - 1 ? 'always' : 'auto',
                    breakAfter: pIdx < pages.length - 1 ? 'page' : 'auto',
                  }}
                >
                  {/* Running Header */}
                  {settings.showHeader ? (
                    <div
                      style={{
                        flexShrink: 0,
                        fontSize: '8pt',
                        color: '#64748B',
                        borderBottom: '1px solid #CBD5E1',
                        paddingBottom: '4px',
                        marginBottom: '8px',
                      }}
                    >
                      {settings.headerText}
                    </div>
                  ) : null}

                  {/* Main page flow body */}
                  <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                    {pageChunks.map((chunk) => (
                      <div key={chunk.id}>{renderUnit(chunk)}</div>
                    ))}
                  </div>

                  {/* Running Footer & Page Numbers */}
                  {settings.showFooter || settings.showPageNumbers ? (
                    <div
                      style={{
                        flexShrink: 0,
                        borderTop: '1px solid #CBD5E1',
                        paddingTop: '4px',
                        marginTop: '8px',
                        fontSize: '8pt',
                        color: '#64748B',
                        display: 'grid',
                        gridTemplateColumns: '1fr auto 1fr',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <span style={{ textAlign: 'left' }}>
                        {settings.showPageNumbers && settings.pageNumberPosition === 'left'
                          ? `Halaman ${pIdx + 1} dari ${pages.length}`
                          : settings.showFooter
                          ? settings.footerText
                          : ''}
                      </span>
                      <span style={{ textAlign: 'center' }}>
                        {settings.showPageNumbers && settings.pageNumberPosition === 'center'
                          ? `Halaman ${pIdx + 1} dari ${pages.length}`
                          : ''}
                      </span>
                      <span style={{ textAlign: 'right' }}>
                        {settings.showPageNumbers && settings.pageNumberPosition === 'right'
                          ? `Halaman ${pIdx + 1} dari ${pages.length}`
                          : settings.showPageNumbers && settings.pageNumberPosition === 'left' && settings.showFooter
                          ? settings.footerText
                          : ''}
                      </span>
                    </div>
                  ) : null}
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Offscreen DOM measurement container matching exact printable width */}
      <div
        aria-hidden="true"
        ref={measureRef}
        className="pointer-events-none fixed left-[-99999px] top-0 bg-white print:hidden"
        style={{
          width: `${contentWidthMm}mm`,
          fontFamily: fontStack,
        }}
      >
        {(['steps', 'assessment', 'resources'] as const).map((key) => {
          const sample = units.find((u) => u.kind === 'table-row' && u.tableKey === key);
          if (!sample || sample.kind !== 'table-row') return null;
          return (
            <table
              key={`thead-${key}`}
              data-measure-thead={key}
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: `${Math.max(7.2, settings.fontSize - 1.5)}pt`,
                tableLayout: 'fixed',
              }}
            >
              <thead>
                <tr>
                  {sample.headers.map((h, i) => (
                    <th
                      key={h}
                      style={{
                        width: sample.colWidths[i],
                        border: '1px solid #94A3B8',
                        padding: '5px 6px',
                        textAlign: 'left',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            </table>
          );
        })}

        {units.map((u) => {
          if (u.kind === 'table-row') {
            return (
              <div key={u.id} data-measure-id={u.id}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: `${Math.max(7.2, settings.fontSize - 1.5)}pt`,
                    tableLayout: 'fixed',
                  }}
                >
                  <tbody>
                    <tr>
                      {u.row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            width: u.colWidths[cIdx],
                            border: '1px solid #94A3B8',
                            padding: '5px 6px',
                            verticalAlign: 'top',
                            lineHeight: 1.42,
                            fontWeight: cIdx === 0 ? 600 : 400,
                            wordBreak: 'break-word',
                          }}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            );
          }
          return (
            <div key={u.id} data-measure-id={u.id} style={{ overflow: 'hidden' }}>
              {renderUnit(u)}
            </div>
          );
        })}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
