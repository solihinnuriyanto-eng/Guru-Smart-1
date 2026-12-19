import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

export interface EditableColumn<T extends object> {
  key: keyof T & string;
  label: string;
  widthClass?: string;
  rows?: number;
  placeholder?: string;
}

interface EditableRpmTableProps<T extends object> {
  title: string;
  description?: string;
  columns: EditableColumn<T>[];
  rows: T[];
  emptyRowFactory: () => T;
  onChange: (nextRows: T[]) => void;
}

export function EditableRpmTable<T extends object>({
  title,
  description,
  columns,
  rows,
  emptyRowFactory,
  onChange,
}: EditableRpmTableProps<T>) {
  const updateCell = (rowIdx: number, key: keyof T & string, val: string) => {
    const next = rows.map((row, idx) => (idx === rowIdx ? { ...row, [key]: val } : row));
    onChange(next);
  };

  const addRow = () => {
    onChange([...rows, emptyRowFactory()]);
  };

  const removeRow = (rowIdx: number) => {
    onChange(rows.filter((_, idx) => idx !== rowIdx));
  };

  const moveRow = (rowIdx: number, dir: -1 | 1) => {
    const target = rowIdx + dir;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const [item] = next.splice(rowIdx, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-[14.5px] font-semibold text-slate-900">
            {title}
          </h3>
          {description && (
            <p className="text-[12px] text-slate-500">{description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Tambah Baris
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[780px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[12px] font-semibold text-slate-600">
              <th className="w-9 py-2.5 pl-3 pr-1 text-center">#</th>
              {columns.map((col) => (
                <th key={String(col.key)} className={`py-2.5 px-2.5 ${col.widthClass ?? ''}`}>
                  {col.label}
                </th>
              ))}
              <th className="w-24 py-2.5 pr-3 pl-1 text-right">Baris</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2} className="py-6 text-center text-[13px] text-slate-500">
                  Tabel masih kosong. Klik &ldquo;Tambah Baris&rdquo; untuk mulai mengisi.
                </td>
              </tr>
            ) : (
              rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-slate-50/40">
                  <td className="py-3 pl-3 pr-1 text-center font-mono text-[11px] text-slate-400 tabular-nums">
                    {rowIdx + 1}
                  </td>
                  {columns.map((col) => (
                    <td key={String(col.key)} className="p-1.5">
                      <textarea
                        rows={col.rows ?? 3}
                        value={String(row[col.key] ?? '')}
                        placeholder={col.placeholder}
                        onChange={(e) => updateCell(rowIdx, col.key, e.target.value)}
                        className="w-full resize-y rounded-md border border-transparent bg-transparent px-2 py-1.5 text-[12.5px] leading-relaxed text-slate-800 placeholder:text-slate-300 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </td>
                  ))}
                  <td className="py-2 pr-2 pl-1 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveRow(rowIdx, -1)}
                        disabled={rowIdx === 0}
                        aria-label="Geser baris ke atas"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveRow(rowIdx, 1)}
                        disabled={rowIdx === rows.length - 1}
                        aria-label="Geser baris ke bawah"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRow(rowIdx)}
                        aria-label="Hapus baris"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
