import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { AcademicEvent } from '../types';
import {
  TODAY_ISO,
  formatIndonesianDate,
  getEventCategoryTone,
  getMonthLabel,
} from '../utils/helpers';

interface AcademicCalendarProps {
  events: AcademicEvent[];
  onAddEvent: (defaultDate: string) => void;
  onDeleteEvent?: (id: string) => void;
  compact?: boolean;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function AcademicCalendar({
  events,
  onAddEvent,
  onDeleteEvent,
  compact = false,
}: AcademicCalendarProps) {
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // December (0-indexed)
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, AcademicEvent[]>();
    for (const ev of events) {
      const existing = map.get(ev.date) ?? [];
      existing.push(ev);
      map.set(ev.date, existing);
    }
    return map;
  }, [events]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Shift Sunday=0 to Monday=0
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { day: number | null; iso: string | null }[] = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, iso: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedEvents = eventsByDate.get(selectedDate) ?? [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(2026);
    setViewMonth(11);
    setSelectedDate(TODAY_ISO);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Month navigation header */}
      <div className="flex items-center justify-between gap-2 pb-4">
        <h3 className="font-display text-[15px] font-semibold text-slate-900">
          {getMonthLabel(viewYear, viewMonth)}
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goToday}
            className="h-8 rounded-md px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            Hari ini
          </button>
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Bulan sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Bulan berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 pb-2 text-center">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="text-[11px] font-medium text-slate-400"
          >
            {day}
          </span>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-1">
        {calendarCells.map((cell, idx) => {
          if (!cell.day || !cell.iso) {
            return <div key={`empty-${idx}`} className={compact ? 'h-9' : 'h-11'} />;
          }
          const isToday = cell.iso === TODAY_ISO;
          const isSelected = cell.iso === selectedDate;
          const dayEvents = eventsByDate.get(cell.iso) ?? [];

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => setSelectedDate(cell.iso!)}
              aria-label={`${formatIndonesianDate(cell.iso)}${
                dayEvents.length > 0 ? `, ${dayEvents.length} agenda` : ''
              }`}
              aria-pressed={isSelected}
              className={`relative flex flex-col items-center justify-center rounded-lg transition-colors duration-150 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                compact ? 'h-9 text-[13px]' : 'h-11 text-[13px]'
              } ${
                isSelected
                  ? 'bg-[#0C192F] font-semibold text-white'
                  : isToday
                  ? 'bg-blue-50 font-semibold text-blue-700 ring-1 ring-blue-200'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{cell.day}</span>
              {dayEvents.length > 0 && (
                <span className="absolute bottom-1 flex items-center gap-0.5">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <span
                      key={ev.id}
                      className={`h-1 w-1 rounded-full ${
                        isSelected ? 'bg-blue-300' : getEventCategoryTone(ev.category).dot
                      }`}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Category legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-4 pb-3 border-b border-slate-100 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
          Akademik
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
          Rapat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
          Ujian
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Libur
        </span>
      </div>

      {/* Selected date agenda list */}
      <div className="flex-1 pt-3.5 flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-2">
          <p className="text-[12px] font-medium text-slate-500">
            {formatIndonesianDate(selectedDate)}
          </p>
          <button
            type="button"
            onClick={() => onAddEvent(selectedDate)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Agenda
          </button>
        </div>

        {selectedEvents.length === 0 ? (
          <div className="py-4 text-[13px] text-slate-500">
            Tidak ada agenda terjadwal pada tanggal ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {selectedEvents.map((ev) => {
              const tone = getEventCategoryTone(ev.category);
              return (
                <div key={ev.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-slate-900 leading-snug">
                      {ev.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-500">
                      <span className={`font-medium ${tone.text}`}>{ev.category}</span>
                      {ev.time ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{ev.time} WIB</span>
                        </>
                      ) : null}
                    </p>
                    {ev.description && (
                      <p className="mt-1 text-[12px] text-slate-500 leading-relaxed">
                        {ev.description}
                      </p>
                    )}
                  </div>
                  {onDeleteEvent && (
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(ev.id)}
                      aria-label={`Hapus agenda ${ev.title}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
