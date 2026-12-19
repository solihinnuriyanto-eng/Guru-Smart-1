import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  PageNumber,
  PageOrientation,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RpmDocument } from '../types';
import { formatIndonesianDate } from './helpers';
import { sanitizeRichHtml } from './safeHtml';

export type PaperSize = 'A4' | 'F4';
export type Orientation = 'portrait' | 'landscape';
export type ExportFontFamily = 'Calibri' | 'Arial' | 'Times New Roman' | 'Georgia';
export type PageNumberPosition = 'left' | 'center' | 'right';

export interface ExportMargins {
  top: number; // mm
  right: number; // mm
  bottom: number; // mm
  left: number; // mm
}

export interface ExportSettings {
  paperSize: PaperSize;
  orientation: Orientation;
  margins: ExportMargins;
  fontFamily: ExportFontFamily;
  fontSize: 9 | 10 | 11 | 12;
  showHeader: boolean;
  headerText: string;
  showFooter: boolean;
  footerText: string;
  showPageNumbers: boolean;
  pageNumberPosition: PageNumberPosition;
  showSignature: boolean;
}

export const PAPER_DIMENSIONS_MM: Record<PaperSize, { width: number; height: number; label: string }> = {
  A4: { width: 210, height: 297, label: 'A4 (210 × 297 mm)' },
  F4: { width: 215, height: 330, label: 'F4 / Folio (215 × 330 mm)' },
};

export const MARGIN_PRESETS: { id: string; label: string; margins: ExportMargins }[] = [
  { id: 'normal', label: 'Normal (20 mm)', margins: { top: 20, right: 20, bottom: 20, left: 20 } },
  { id: 'narrow', label: 'Rapat (12 mm)', margins: { top: 12, right: 12, bottom: 12, left: 12 } },
  { id: 'official', label: 'Resmi (25/20 mm)', margins: { top: 25, right: 20, bottom: 20, left: 25 } },
  { id: 'wide', label: 'Lebar (25 mm)', margins: { top: 25, right: 25, bottom: 25, left: 25 } },
];

export const FONT_CSS_STACKS: Record<ExportFontFamily, string> = {
  Calibri: 'Calibri, "Plus Jakarta Sans", "DM Sans", sans-serif',
  Arial: 'Arial, Helvetica, sans-serif',
  'Times New Roman': '"Times New Roman", Times, Georgia, serif',
  Georgia: 'Georgia, "Times New Roman", serif',
};

export function getPageSizeMm(paperSize: PaperSize, orientation: Orientation) {
  const base = PAPER_DIMENSIONS_MM[paperSize];
  return orientation === 'portrait'
    ? { width: base.width, height: base.height }
    : { width: base.height, height: base.width };
}

export function createDefaultExportSettings(rpm: RpmDocument): ExportSettings {
  return {
    paperSize: 'A4',
    orientation: 'portrait',
    margins: { top: 20, right: 20, bottom: 20, left: 20 },
    fontFamily: 'Calibri',
    fontSize: 10,
    showHeader: true,
    headerText: `${rpm.input.school} · Rencana Pembelajaran Mendalam (RPM)`,
    showFooter: true,
    footerText: `GURU SMART · ${rpm.input.subject} · ${rpm.input.className}`,
    showPageNumbers: true,
    pageNumberPosition: 'right',
    showSignature: true,
  };
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64) || 'dokumen-rpm'
  );
}

// --- Safe HTML to Structured Block AST ---

interface InlineRun {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export type RichBlock =
  | { kind: 'heading'; runs: InlineRun[] }
  | { kind: 'paragraph'; runs: InlineRun[] }
  | { kind: 'blockquote'; runs: InlineRun[] }
  | { kind: 'bullet'; runs: InlineRun[] }
  | { kind: 'numbered'; index: number; runs: InlineRun[] };

function extractRuns(node: Node, style = { bold: false, italic: false, underline: false }): InlineRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    return text ? [{ text, ...style }] : [];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') return [{ text: '\n', ...style }];
  const nextStyle = {
    bold: style.bold || tag === 'strong' || tag === 'b',
    italic: style.italic || tag === 'em' || tag === 'i',
    underline: style.underline || tag === 'u',
  };
  return Array.from(el.childNodes).flatMap((child) => extractRuns(child, nextStyle));
}

function normalizeRuns(runs: InlineRun[]): InlineRun[] {
  const joined = runs.filter((r) => r.text.length > 0);
  if (joined.length === 0) return [];
  return joined;
}

export function parseRichHtmlToBlocks(rawHtml: string): RichBlock[] {
  const clean = sanitizeRichHtml(rawHtml);
  if (!clean || typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return [];

  const blocks: RichBlock[] = [];
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const t = (child.textContent ?? '').trim();
      if (t) blocks.push({ kind: 'paragraph', runs: [{ text: t, bold: false, italic: false, underline: false }] });
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    const el = child as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'h3' || tag === 'h4') {
      const runs = normalizeRuns(extractRuns(el));
      if (runs.length) blocks.push({ kind: 'heading', runs });
    } else if (tag === 'blockquote') {
      const runs = normalizeRuns(extractRuns(el));
      if (runs.length) blocks.push({ kind: 'blockquote', runs });
    } else if (tag === 'ul') {
      for (const li of Array.from(el.children)) {
        const runs = normalizeRuns(extractRuns(li));
        if (runs.length) blocks.push({ kind: 'bullet', runs });
      }
    } else if (tag === 'ol') {
      let idx = 1;
      for (const li of Array.from(el.children)) {
        const runs = normalizeRuns(extractRuns(li));
        if (runs.length) {
          blocks.push({ kind: 'numbered', index: idx, runs });
          idx += 1;
        }
      }
    } else {
      const runs = normalizeRuns(extractRuns(el));
      if (runs.length) blocks.push({ kind: 'paragraph', runs });
    }
  }
  return blocks;
}

// --- Unit conversion ---
const mmToTwip = (mm: number) => Math.round((mm / 25.4) * 1440);
const ptToHalfPt = (pt: number) => Math.round(pt * 2);

function mapDocxAlignment(pos: PageNumberPosition) {
  if (pos === 'left') return AlignmentType.LEFT;
  if (pos === 'center') return AlignmentType.CENTER;
  return AlignmentType.RIGHT;
}

// ============================================================
// 1. REAL EDITABLE DOCX EXPORT (OpenXML via `docx`)
// ============================================================

export async function exportRpmToDocx(rpm: RpmDocument, settings: ExportSettings): Promise<void> {
  const { input, content } = rpm;
  const pageMm = getPageSizeMm(settings.paperSize, settings.orientation);
  const contentWidthTwips =
    mmToTwip(pageMm.width) - mmToTwip(settings.margins.left) - mmToTwip(settings.margins.right);
  const font = settings.fontFamily;
  const baseSize = ptToHalfPt(settings.fontSize);
  const smallSize = ptToHalfPt(Math.max(8, settings.fontSize - 1));
  const tableSize = ptToHalfPt(Math.max(7.5, settings.fontSize - 1.5));

  const borderLine = { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' };
  const cellBorders = { top: borderLine, bottom: borderLine, left: borderLine, right: borderLine };
  const cellMargins = { top: 80, bottom: 80, left: 110, right: 110 };

  const makeRuns = (runs: InlineRun[], size = baseSize, defaultColor = '1E293B') =>
    runs.map(
      (r) =>
        new TextRun({
          text: r.text,
          font,
          size,
          bold: r.bold,
          italics: r.italic,
          underline: r.underline ? {} : undefined,
          color: r.bold ? '0F172A' : defaultColor,
        })
    );

  const sectionHeading = (text: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      keepNext: true,
      spacing: { before: 240, after: 110 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 8, color: '0C192F', space: 3 },
      },
      children: [
        new TextRun({
          text,
          font,
          size: ptToHalfPt(settings.fontSize + 1.5),
          bold: true,
          color: '0C192F',
        }),
      ],
    });

  const subHeading = (text: string) =>
    new Paragraph({
      keepNext: true,
      spacing: { before: 140, after: 60 },
      children: [
        new TextRun({
          text,
          font,
          size: ptToHalfPt(settings.fontSize + 0.5),
          bold: true,
          color: '1D4ED8',
        }),
      ],
    });

  const richBlocksToDocx = (html: string): Paragraph[] => {
    const blocks = parseRichHtmlToBlocks(html);
    if (blocks.length === 0) {
      return [
        new Paragraph({
          spacing: { after: 80 },
          children: [new TextRun({ text: '-', font, size: baseSize, color: '64748B' })],
        }),
      ];
    }
    return blocks.map((b) => {
      if (b.kind === 'heading') {
        return new Paragraph({
          keepNext: true,
          spacing: { before: 120, after: 60 },
          children: makeRuns(b.runs.map((r) => ({ ...r, bold: true })), baseSize, '0F172A'),
        });
      }
      if (b.kind === 'blockquote') {
        return new Paragraph({
          spacing: { before: 80, after: 100 },
          indent: { left: 320, right: 160 },
          shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
          border: {
            top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 6 },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 6 },
            left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 8 },
            right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 8 },
          },
          children: makeRuns(b.runs.map((r) => ({ ...r, italic: true })), baseSize, '334155'),
        });
      }
      if (b.kind === 'bullet') {
        return new Paragraph({
          spacing: { after: 60, line: 276 },
          indent: { left: 360, hanging: 180 },
          children: [
            new TextRun({ text: '•  ', font, size: baseSize, color: '0C192F', bold: true }),
            ...makeRuns(b.runs),
          ],
        });
      }
      if (b.kind === 'numbered') {
        return new Paragraph({
          spacing: { after: 60, line: 276 },
          indent: { left: 380, hanging: 220 },
          children: [
            new TextRun({ text: `${b.index}. `, font, size: baseSize, color: '0C192F', bold: true }),
            ...makeRuns(b.runs),
          ],
        });
      }
      return new Paragraph({
        spacing: { after: 90, line: 280 },
        alignment: AlignmentType.JUSTIFIED,
        children: makeRuns(b.runs),
      });
    });
  };

  const makeStyledTable = (headers: string[], ratios: number[], dataRows: string[][]) => {
    const colWidths = ratios.map((r) => Math.floor(contentWidthTwips * r));
    const headerRow = new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: headers.map(
        (label, idx) =>
          new TableCell({
            width: { size: colWidths[idx], type: WidthType.DXA },
            borders: cellBorders,
            margins: cellMargins,
            shading: { type: ShadingType.CLEAR, fill: 'EEF2F7' },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: label,
                    font,
                    size: tableSize,
                    bold: true,
                    color: '0C192F',
                  }),
                ],
              }),
            ],
          })
      ),
    });

    const bodyRows = dataRows.map(
      (cells, rIdx) =>
        new TableRow({
          cantSplit: true,
          children: cells.map(
            (val, cIdx) =>
              new TableCell({
                width: { size: colWidths[cIdx], type: WidthType.DXA },
                borders: cellBorders,
                margins: cellMargins,
                shading: rIdx % 2 === 1 ? { type: ShadingType.CLEAR, fill: 'F8FAFC' } : undefined,
                children: val.split('\n').map(
                  (line) =>
                    new Paragraph({
                      spacing: { before: 0, after: 30, line: 255 },
                      children: [
                        new TextRun({
                          text: line,
                          font,
                          size: tableSize,
                          bold: cIdx === 0,
                          color: cIdx === 0 ? '0F172A' : '1E293B',
                        }),
                      ],
                    })
                ),
              })
          ),
        })
    );

    return new Table({
      width: { size: contentWidthTwips, type: WidthType.DXA },
      columnWidths: colWidths,
      rows: [headerRow, ...bodyRows],
    });
  };

  // Build identity grid table (unbreakable)
  const metaColWidths = [0.22, 0.28, 0.21, 0.29].map((r) => Math.floor(contentWidthTwips * r));
  const metaPairs: Array<[string, string, string, string]> = [
    ['Guru Pengampu', input.teacherName, 'Mata Pelajaran', input.subject],
    ['NIP', input.teacherNip || '-', 'Kelas / Fase', `${input.className} (${input.phase})`],
    ['Semester', input.semester, 'Alokasi Waktu', `${input.durationJP} (${input.meetingCount} pert.)`],
    ['Topik Materi', input.topic, 'Tanggal', formatIndonesianDate(input.lessonDate)],
  ];
  const metaBorder = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  const identityTable = new Table({
    width: { size: contentWidthTwips, type: WidthType.DXA },
    columnWidths: metaColWidths,
    rows: metaPairs.map(
      ([k1, v1, k2, v2]) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: metaColWidths[0], type: WidthType.DXA },
              borders: { top: metaBorder, bottom: metaBorder, left: metaBorder, right: metaBorder },
              margins: { top: 60, bottom: 60, left: 90, right: 90 },
              shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
              children: [new Paragraph({ children: [new TextRun({ text: k1, font, size: smallSize, bold: true, color: '475569' })] })],
            }),
            new TableCell({
              width: { size: metaColWidths[1], type: WidthType.DXA },
              borders: { top: metaBorder, bottom: metaBorder, left: metaBorder, right: metaBorder },
              margins: { top: 60, bottom: 60, left: 90, right: 90 },
              children: [new Paragraph({ children: [new TextRun({ text: v1, font, size: smallSize, color: '0F172A' })] })],
            }),
            new TableCell({
              width: { size: metaColWidths[2], type: WidthType.DXA },
              borders: { top: metaBorder, bottom: metaBorder, left: metaBorder, right: metaBorder },
              margins: { top: 60, bottom: 60, left: 90, right: 90 },
              shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
              children: [new Paragraph({ children: [new TextRun({ text: k2, font, size: smallSize, bold: true, color: '475569' })] })],
            }),
            new TableCell({
              width: { size: metaColWidths[3], type: WidthType.DXA },
              borders: { top: metaBorder, bottom: metaBorder, left: metaBorder, right: metaBorder },
              margins: { top: 60, bottom: 60, left: 90, right: 90 },
              children: [new Paragraph({ children: [new TextRun({ text: v2, font, size: smallSize, color: '0F172A' })] })],
            }),
          ],
        })
    ),
  });

  // Signature table
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const sigHalf = Math.floor(contentWidthTwips / 2);
  const signatureTable = new Table({
    width: { size: contentWidthTwips, type: WidthType.DXA },
    columnWidths: [sigHalf, contentWidthTwips - sigHalf],
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: sigHalf, type: WidthType.DXA },
            borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 280 }, children: [new TextRun({ text: 'Mengetahui,', font, size: smallSize })] }),
              new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Kepala ${input.school}`, font, size: smallSize })] }),
              new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 720 }, children: [new TextRun({ text: '( ........................................ )', font, size: smallSize, bold: true })] }),
              new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'NIP. ........................................', font, size: ptToHalfPt(Math.max(8, settings.fontSize - 1.5)), color: '475569' })] }),
            ],
          }),
          new TableCell({
            width: { size: contentWidthTwips - sigHalf, type: WidthType.DXA },
            borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 280 }, children: [new TextRun({ text: formatIndonesianDate(input.lessonDate, false), font, size: smallSize })] }),
              new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Guru Mata Pelajaran', font, size: smallSize })] }),
              new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 720 }, children: [new TextRun({ text: input.teacherName, font, size: smallSize, bold: true, underline: {} })] }),
              new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `NIP. ${input.teacherNip || '-'}`, font, size: ptToHalfPt(Math.max(8, settings.fontSize - 1.5)), color: '475569' })] }),
            ],
          }),
        ],
      }),
    ],
  });

  // Running Header & Footer
  const headerObj = settings.showHeader
    ? new Header({
        children: [
          new Paragraph({
            spacing: { after: 60 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 4 } },
            children: [
              new TextRun({
                text: settings.headerText,
                font,
                size: ptToHalfPt(8.5),
                color: '64748B',
              }),
            ],
          }),
        ],
      })
    : undefined;

  const footerChildren: Paragraph[] = [];
  if (settings.showFooter && settings.footerText.trim()) {
    footerChildren.push(
      new Paragraph({
        spacing: { before: 60 },
        border: { top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 4 } },
        alignment: settings.showPageNumbers && settings.pageNumberPosition === 'left' ? AlignmentType.RIGHT : AlignmentType.LEFT,
        children: [
          new TextRun({
            text: settings.footerText,
            font,
            size: ptToHalfPt(8.5),
            color: '64748B',
          }),
        ],
      })
    );
  }
  if (settings.showPageNumbers) {
    footerChildren.push(
      new Paragraph({
        alignment: mapDocxAlignment(settings.pageNumberPosition),
        spacing: { before: footerChildren.length ? 20 : 60 },
        border:
          footerChildren.length === 0
            ? { top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 4 } }
            : undefined,
        children: [
          new TextRun({ text: 'Halaman ', font, size: ptToHalfPt(8.5), color: '64748B' }),
          new TextRun({ children: [PageNumber.CURRENT], font, size: ptToHalfPt(8.5), bold: true, color: '334155' }),
          new TextRun({ text: ' dari ', font, size: ptToHalfPt(8.5), color: '64748B' }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], font, size: ptToHalfPt(8.5), bold: true, color: '334155' }),
        ],
      })
    );
  }

  const footerObj = footerChildren.length > 0 ? new Footer({ children: footerChildren }) : undefined;

  const docChildren: (Paragraph | Table)[] = [
    // Formal letterhead
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: input.school.toUpperCase(),
          font,
          size: ptToHalfPt(settings.fontSize),
          bold: true,
          color: '475569',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: 'RENCANA PEMBELAJARAN MENDALAM (RPM)',
          font,
          size: ptToHalfPt(settings.fontSize + 5),
          bold: true,
          color: '0C192F',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      border: { bottom: { style: BorderStyle.DOUBLE, size: 6, color: '0C192F', space: 6 } },
      children: [
        new TextRun({
          text: rpm.title,
          font,
          size: ptToHalfPt(settings.fontSize + 1),
          color: '334155',
        }),
      ],
    }),

    sectionHeading('A. Identitas Pembelajaran'),
    identityTable,

    sectionHeading('B. Identifikasi & Kesiapan Peserta Didik'),
    subHeading('Kesiapan Peserta Didik'),
    ...richBlocksToDocx(content.studentReadinessHtml),
    subHeading('Konteks & Relevansi Materi'),
    ...richBlocksToDocx(content.materialContextHtml),
    new Paragraph({
      spacing: { before: 80, after: 80 },
      children: [
        new TextRun({ text: 'Dimensi Profil Lulusan: ', font, size: baseSize, bold: true, color: '0F172A' }),
        new TextRun({ text: input.graduateDimensions.join(' · '), font, size: baseSize, color: '1E293B' }),
      ],
    }),

    sectionHeading('C. Desain Pembelajaran'),
    new Paragraph({
      spacing: { after: 80, line: 276 },
      children: [
        new TextRun({
          text: `Capaian Pembelajaran (${input.cpCode} — ${input.cpElement}): `,
          font,
          size: baseSize,
          bold: true,
          color: '0F172A',
        }),
        new TextRun({ text: input.cpDescription, font, size: baseSize, color: '1E293B' }),
      ],
    }),
    subHeading('Alur Tujuan Pembelajaran (ATP)'),
    ...input.atpSnapshots.map(
      (a) =>
        new Paragraph({
          spacing: { after: 60, line: 268 },
          indent: { left: 320, hanging: 160 },
          children: [
            new TextRun({ text: '•  ', font, size: baseSize, bold: true, color: '0C192F' }),
            new TextRun({ text: `${a.code}: `, font, size: baseSize, bold: true, color: '0F172A' }),
            new TextRun({ text: `${a.objective} `, font, size: baseSize, color: '1E293B' }),
            new TextRun({ text: `(Indikator: ${a.indicator})`, font, size: smallSize, italics: true, color: '475569' }),
          ],
        })
    ),
    new Paragraph({
      spacing: { before: 60, after: 80 },
      children: [
        new TextRun({ text: 'Model Pembelajaran: ', font, size: baseSize, bold: true, color: '0F172A' }),
        new TextRun({ text: `${input.model}   |   `, font, size: baseSize, color: '1E293B' }),
        new TextRun({ text: 'Kemitraan: ', font, size: baseSize, bold: true, color: '0F172A' }),
        new TextRun({ text: input.partnership || '-', font, size: baseSize, color: '1E293B' }),
      ],
    }),
    subHeading('Lintas Disiplin Ilmu'),
    ...richBlocksToDocx(content.crossDisciplineHtml),
    subHeading('Ringkasan Desain Pembelajaran'),
    ...richBlocksToDocx(content.learningDesignSummaryHtml),

    sectionHeading('D. Pengalaman Belajar'),
    subHeading('1. Memahami'),
    ...richBlocksToDocx(content.understandingHtml),
    subHeading('2. Mengaplikasi'),
    ...richBlocksToDocx(content.applyingHtml),
    subHeading('3. Merefleksi'),
    ...richBlocksToDocx(content.reflectingHtml),

    sectionHeading('E. Skenario Langkah Pembelajaran'),
    makeStyledTable(
      ['Tahap', 'Alokasi', 'Prinsip', 'Aktivitas Guru', 'Aktivitas Peserta Didik'],
      [0.15, 0.11, 0.14, 0.30, 0.30],
      content.stepsTable.map((r) => [r.stage, r.duration, r.principle, r.teacherActivity, r.studentActivity])
    ),

    sectionHeading('F. Asesmen & Rubrik Penilaian'),
    makeStyledTable(
      ['Jenis', 'Teknik & Instrumen', 'Indikator', 'Mahir (4)', 'Cukup (3)', 'Perlu Bimbingan'],
      [0.14, 0.15, 0.18, 0.18, 0.18, 0.17],
      content.assessmentTable.map((r) => [
        r.assessmentType,
        r.technique,
        r.indicator,
        r.proficient,
        r.developing,
        r.needsGuidance,
      ])
    ),

    sectionHeading('G. Sumber Belajar & Media'),
    makeStyledTable(
      ['Komponen', 'Judul / Media', 'Cara Pemanfaatan', 'Keterangan'],
      [0.20, 0.28, 0.30, 0.22],
      content.resourcesTable.map((r) => [r.category, r.title, r.usage, r.notes])
    ),

    sectionHeading('H. Diferensiasi, Remedial & Pengayaan'),
    ...richBlocksToDocx(content.differentiationHtml),

    sectionHeading('I. Lampiran LKPD Kontekstual'),
    ...richBlocksToDocx(content.worksheetHtml),
  ];

  if (settings.showSignature) {
    docChildren.push(signatureTable);
  }

  const docxDoc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font,
            size: baseSize,
            color: '1E293B',
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: mmToTwip(PAPER_DIMENSIONS_MM[settings.paperSize].width),
              height: mmToTwip(PAPER_DIMENSIONS_MM[settings.paperSize].height),
              orientation:
                settings.orientation === 'landscape'
                  ? PageOrientation.LANDSCAPE
                  : PageOrientation.PORTRAIT,
            },
            margin: {
              top: mmToTwip(settings.margins.top),
              right: mmToTwip(settings.margins.right),
              bottom: mmToTwip(settings.margins.bottom),
              left: mmToTwip(settings.margins.left),
              header: mmToTwip(Math.max(6, settings.margins.top * 0.45)),
              footer: mmToTwip(Math.max(6, settings.margins.bottom * 0.45)),
            },
          },
        },
        headers: headerObj ? { default: headerObj } : undefined,
        footers: footerObj ? { default: footerObj } : undefined,
        children: docChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(docxDoc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugifyFilename(rpm.title)}-${settings.paperSize.toLowerCase()}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================
// 2. REAL VECTOR PDF EXPORT (`jspdf` + `jspdf-autotable`)
// ============================================================

function mapPdfFont(font: ExportFontFamily): 'helvetica' | 'times' {
  return font === 'Times New Roman' || font === 'Georgia' ? 'times' : 'helvetica';
}

export async function exportRpmToPdf(rpm: RpmDocument, settings: ExportSettings): Promise<void> {
  const { input, content } = rpm;
  const baseMm = PAPER_DIMENSIONS_MM[settings.paperSize];
  const pdf = new jsPDF({
    orientation: settings.orientation,
    unit: 'mm',
    format: [baseMm.width, baseMm.height],
    compress: true,
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const { top, right, bottom, left } = settings.margins;
  const contentW = pageW - left - right;
  const pdfFont = mapPdfFont(settings.fontFamily);
  const basePt = settings.fontSize;
  const lineMm = basePt * 0.46;
  const totalPagesExp = '{total_pages_count_string}';

  const headerReserve = settings.showHeader ? 5 : 0;
  const footerReserve = settings.showFooter || settings.showPageNumbers ? 7 : 0;
  const startY = top + headerReserve;
  const maxY = pageH - bottom - footerReserve;

  let y = startY;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > maxY) {
      pdf.addPage();
      y = startY;
    }
  };

  const drawTextLines = (
    text: string,
    opts: { size?: number; style?: 'normal' | 'bold' | 'italic'; color?: [number, number, number]; indent?: number; after?: number; width?: number } = {}
  ) => {
    const size = opts.size ?? basePt;
    const style = opts.style ?? 'normal';
    const indent = opts.indent ?? 0;
    const width = opts.width ?? contentW - indent;
    const stepMm = size * 0.46;
    pdf.setFont(pdfFont, style);
    pdf.setFontSize(size);
    pdf.setTextColor(...(opts.color ?? [30, 41, 59]));

    const lines = pdf.splitTextToSize(text, Math.max(20, width)) as string[];
    for (const line of lines) {
      ensureSpace(stepMm + 1);
      pdf.text(line, left + indent, y);
      y += stepMm;
    }
    if (opts.after) y += opts.after;
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(16); // Never orphan heading from following content
    y += 4;
    pdf.setFont(pdfFont, 'bold');
    pdf.setFontSize(basePt + 1.5);
    pdf.setTextColor(12, 25, 47);
    pdf.text(title, left, y);
    y += 2;
    pdf.setDrawColor(12, 25, 47);
    pdf.setLineWidth(0.5);
    pdf.line(left, y, pageW - right, y);
    y += 5;
  };

  const drawSubHeading = (title: string) => {
    ensureSpace(12);
    y += 2;
    pdf.setFont(pdfFont, 'bold');
    pdf.setFontSize(basePt + 0.3);
    pdf.setTextColor(29, 78, 216);
    pdf.text(title, left, y);
    y += 4.5;
  };

  const drawRichHtml = (html: string) => {
    const blocks = parseRichHtmlToBlocks(html);
    for (const b of blocks) {
      const plain = b.runs.map((r) => r.text).join('').replace(/\s+/g, ' ').trim();
      if (!plain) continue;
      if (b.kind === 'heading') {
        ensureSpace(10);
        drawTextLines(plain, { size: basePt, style: 'bold', color: [15, 23, 42], after: 1.5 });
      } else if (b.kind === 'blockquote') {
        pdf.setFont(pdfFont, 'italic');
        pdf.setFontSize(basePt - 0.3);
        const lines = pdf.splitTextToSize(plain, contentW - 10) as string[];
        const boxH = lines.length * lineMm + 5;
        ensureSpace(boxH + 2);
        pdf.setFillColor(248, 250, 252);
        pdf.setDrawColor(203, 213, 225);
        pdf.setLineWidth(0.25);
        pdf.rect(left + 2, y - 3.5, contentW - 4, boxH, 'FD');
        pdf.setTextColor(51, 65, 85);
        let qy = y + 0.5;
        for (const l of lines) {
          pdf.text(l, left + 5, qy);
          qy += lineMm;
        }
        y += boxH + 2.5;
      } else if (b.kind === 'bullet') {
        pdf.setFont(pdfFont, 'bold');
        pdf.setFontSize(basePt);
        pdf.setTextColor(12, 25, 47);
        ensureSpace(lineMm + 1);
        pdf.text('•', left + 2.5, y);
        drawTextLines(plain, { indent: 6, after: 1.2 });
      } else if (b.kind === 'numbered') {
        pdf.setFont(pdfFont, 'bold');
        pdf.setFontSize(basePt);
        pdf.setTextColor(12, 25, 47);
        ensureSpace(lineMm + 1);
        pdf.text(`${b.index}.`, left + 1.5, y);
        drawTextLines(plain, { indent: 7, after: 1.2 });
      } else {
        drawTextLines(plain, { after: 2.2 });
      }
    }
  };

  // --- Letterhead ---
  pdf.setFont(pdfFont, 'bold');
  pdf.setFontSize(basePt);
  pdf.setTextColor(71, 85, 105);
  pdf.text(input.school.toUpperCase(), pageW / 2, y + 1, { align: 'center' });
  y += 6;

  pdf.setFont(pdfFont, 'bold');
  pdf.setFontSize(basePt + 5.5);
  pdf.setTextColor(12, 25, 47);
  pdf.text('RENCANA PEMBELAJARAN MENDALAM (RPM)', pageW / 2, y, { align: 'center' });
  y += 5.5;

  pdf.setFont(pdfFont, 'normal');
  pdf.setFontSize(basePt + 0.5);
  pdf.setTextColor(51, 65, 85);
  const titleLines = pdf.splitTextToSize(rpm.title, contentW - 10) as string[];
  pdf.text(titleLines, pageW / 2, y, { align: 'center' });
  y += titleLines.length * (lineMm + 0.3) + 2;

  pdf.setDrawColor(12, 25, 47);
  pdf.setLineWidth(0.75);
  pdf.line(left, y, pageW - right, y);
  pdf.setLineWidth(0.25);
  pdf.line(left, y + 1, pageW - right, y + 1);
  y += 6;

  // --- A. Identitas ---
  drawSectionHeading('A. Identitas Pembelajaran');
  autoTable(pdf, {
    startY: y,
    margin: { top: startY, right, bottom: bottom + footerReserve, left },
    theme: 'grid',
    rowPageBreak: 'avoid',
    styles: {
      font: pdfFont,
      fontSize: Math.max(8, basePt - 0.8),
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { fillColor: [248, 250, 252], fontStyle: 'bold', cellWidth: contentW * 0.21 },
      1: { cellWidth: contentW * 0.29 },
      2: { fillColor: [248, 250, 252], fontStyle: 'bold', cellWidth: contentW * 0.21 },
      3: { cellWidth: contentW * 0.29 },
    },
    body: [
      ['Guru Pengampu', input.teacherName, 'Mata Pelajaran', input.subject],
      ['NIP', input.teacherNip || '-', 'Kelas / Fase', `${input.className} (${input.phase})`],
      ['Semester', input.semester, 'Alokasi Waktu', `${input.durationJP} (${input.meetingCount} pert.)`],
      ['Topik Materi', input.topic, 'Tanggal', formatIndonesianDate(input.lessonDate)],
    ],
  });
  y = ((pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 4;

  // --- B. Identifikasi ---
  drawSectionHeading('B. Identifikasi & Kesiapan Peserta Didik');
  drawSubHeading('Kesiapan Peserta Didik');
  drawRichHtml(content.studentReadinessHtml);
  drawSubHeading('Konteks & Relevansi Materi');
  drawRichHtml(content.materialContextHtml);
  drawTextLines(`Dimensi Profil Lulusan: ${input.graduateDimensions.join(' · ')}`, {
    style: 'bold',
    color: [15, 23, 42],
    after: 2,
  });

  // --- C. Desain ---
  drawSectionHeading('C. Desain Pembelajaran');
  drawTextLines(`Capaian Pembelajaran (${input.cpCode} — ${input.cpElement}): ${input.cpDescription}`, { after: 2 });
  drawSubHeading('Alur Tujuan Pembelajaran (ATP)');
  for (const a of input.atpSnapshots) {
    ensureSpace(lineMm + 1);
    pdf.setFont(pdfFont, 'bold');
    pdf.setFontSize(basePt);
    pdf.setTextColor(12, 25, 47);
    pdf.text('•', left + 2.5, y);
    drawTextLines(`${a.code}: ${a.objective} (Indikator: ${a.indicator})`, { indent: 6, after: 1.5 });
  }
  drawTextLines(`Model Pembelajaran: ${input.model}   |   Kemitraan: ${input.partnership || '-'}`, {
    style: 'bold',
    after: 2,
  });
  drawSubHeading('Lintas Disiplin Ilmu');
  drawRichHtml(content.crossDisciplineHtml);
  drawSubHeading('Ringkasan Desain Pembelajaran');
  drawRichHtml(content.learningDesignSummaryHtml);

  // --- D. Pengalaman Belajar ---
  drawSectionHeading('D. Pengalaman Belajar');
  drawSubHeading('1. Memahami');
  drawRichHtml(content.understandingHtml);
  drawSubHeading('2. Mengaplikasi');
  drawRichHtml(content.applyingHtml);
  drawSubHeading('3. Merefleksi');
  drawRichHtml(content.reflectingHtml);

  const runTable = (
    head: string[],
    body: string[][],
    ratios: number[]
  ) => {
    const colStyles: Record<number, { cellWidth: number; fontStyle?: 'bold' }> = {};
    ratios.forEach((r, idx) => {
      colStyles[idx] = {
        cellWidth: contentW * r,
        ...(idx === 0 ? { fontStyle: 'bold' as const } : {}),
      };
    });
    autoTable(pdf, {
      startY: y,
      margin: { top: startY, right, bottom: bottom + footerReserve, left },
      head: [head],
      body,
      theme: 'grid',
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      styles: {
        font: pdfFont,
        fontSize: Math.max(7.2, basePt - 1.5),
        cellPadding: 2.2,
        textColor: [30, 41, 59],
        lineColor: [148, 163, 184],
        lineWidth: 0.2,
        valign: 'top',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [238, 242, 247],
        textColor: [12, 25, 47],
        fontStyle: 'bold',
        lineColor: [148, 163, 184],
        lineWidth: 0.25,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: colStyles,
    });
    y = ((pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 4;
  };

  // --- E. Tabel Skenario ---
  drawSectionHeading('E. Skenario Langkah Pembelajaran');
  runTable(
    ['Tahap', 'Alokasi', 'Prinsip', 'Aktivitas Guru', 'Aktivitas Peserta Didik'],
    content.stepsTable.map((r) => [r.stage, r.duration, r.principle, r.teacherActivity, r.studentActivity]),
    [0.15, 0.11, 0.14, 0.30, 0.30]
  );

  // --- F. Tabel Asesmen ---
  drawSectionHeading('F. Asesmen & Rubrik Penilaian');
  runTable(
    ['Jenis', 'Teknik & Instrumen', 'Indikator', 'Mahir (4)', 'Cukup (3)', 'Perlu Bimbingan'],
    content.assessmentTable.map((r) => [
      r.assessmentType,
      r.technique,
      r.indicator,
      r.proficient,
      r.developing,
      r.needsGuidance,
    ]),
    [0.14, 0.15, 0.18, 0.18, 0.18, 0.17]
  );

  // --- G. Tabel Sumber Belajar ---
  drawSectionHeading('G. Sumber Belajar & Media');
  runTable(
    ['Komponen', 'Judul / Media', 'Cara Pemanfaatan', 'Keterangan'],
    content.resourcesTable.map((r) => [r.category, r.title, r.usage, r.notes]),
    [0.20, 0.28, 0.30, 0.22]
  );

  // --- H & I ---
  drawSectionHeading('H. Diferensiasi, Remedial & Pengayaan');
  drawRichHtml(content.differentiationHtml);

  drawSectionHeading('I. Lampiran LKPD Kontekstual');
  drawRichHtml(content.worksheetHtml);

  // --- Signature ---
  if (settings.showSignature) {
    ensureSpace(34);
    y += 8;
    const leftCenter = left + contentW * 0.25;
    const rightCenter = left + contentW * 0.75;
    pdf.setFont(pdfFont, 'normal');
    pdf.setFontSize(Math.max(8.5, basePt - 0.5));
    pdf.setTextColor(51, 65, 85);
    pdf.text('Mengetahui,', leftCenter, y, { align: 'center' });
    pdf.text(formatIndonesianDate(input.lessonDate, false), rightCenter, y, { align: 'center' });
    y += 4.5;
    pdf.text(`Kepala ${input.school}`, leftCenter, y, { align: 'center' });
    pdf.text('Guru Mata Pelajaran', rightCenter, y, { align: 'center' });
    y += 18;
    pdf.setFont(pdfFont, 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('( ........................................ )', leftCenter, y, { align: 'center' });
    pdf.text(input.teacherName, rightCenter, y, { align: 'center' });
    const nameWidth = pdf.getTextWidth(input.teacherName);
    pdf.setDrawColor(15, 23, 42);
    pdf.setLineWidth(0.25);
    pdf.line(rightCenter - nameWidth / 2, y + 0.8, rightCenter + nameWidth / 2, y + 0.8);
    y += 4.5;
    pdf.setFont(pdfFont, 'normal');
    pdf.setFontSize(Math.max(7.5, basePt - 1.2));
    pdf.setTextColor(71, 85, 105);
    pdf.text('NIP. ........................................', leftCenter, y, { align: 'center' });
    pdf.text(`NIP. ${input.teacherNip || '-'}`, rightCenter, y, { align: 'center' });
  }

  // Paint consistent running header, footer, and page numbers on EVERY page
  const pageCount = pdf.getNumberOfPages();
  for (let p = 1; p <= pageCount; p += 1) {
    pdf.setPage(p);
    if (settings.showHeader && settings.headerText.trim()) {
      const hy = Math.max(6, top - 2);
      pdf.setFont(pdfFont, 'normal');
      pdf.setFontSize(7.8);
      pdf.setTextColor(100, 116, 139);
      pdf.text(settings.headerText, left, hy);
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.2);
      pdf.line(left, hy + 1.5, pageW - right, hy + 1.5);
    }

    if (settings.showFooter || settings.showPageNumbers) {
      const fy = pageH - Math.max(6, bottom - 3);
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.2);
      pdf.line(left, fy - 3.5, pageW - right, fy - 3.5);
      pdf.setFont(pdfFont, 'normal');
      pdf.setFontSize(7.8);
      pdf.setTextColor(100, 116, 139);

      if (settings.showFooter && settings.footerText.trim()) {
        const alignFooter =
          settings.showPageNumbers && settings.pageNumberPosition === 'left' ? 'right' : 'left';
        const fx = alignFooter === 'right' ? pageW - right : left;
        pdf.text(settings.footerText, fx, fy, { align: alignFooter });
      }

      if (settings.showPageNumbers) {
        const pageStr = `Halaman ${p} dari ${totalPagesExp}`;
        const px =
          settings.pageNumberPosition === 'left'
            ? left
            : settings.pageNumberPosition === 'center'
            ? pageW / 2
            : pageW - right;
        pdf.text(pageStr, px, fy, { align: settings.pageNumberPosition });
      }
    }
  }

  if (typeof pdf.putTotalPages === 'function') {
    pdf.putTotalPages(totalPagesExp);
  }

  pdf.save(`${slugifyFilename(rpm.title)}-${settings.paperSize.toLowerCase()}.pdf`);
}
