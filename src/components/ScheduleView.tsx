import { Plus, Trash2, Clock } from 'lucide-react';
import { AcademicEvent, DayOfWeek, TeachingSession } from '../types';
import { TODAY_DAY_NAME, TODAY_ISO } from '../utils/helpers';
import { AcademicCalendar } from './AcademicCalendar';

interface ScheduleViewProps {
  schedule: TeachingSession[];
  events: AcademicEvent[];
  onAddSession: () => void;
  onDeleteSession: (id: string) => void;
  onAddEvent: (defaultDate?: string) => void;
  onDeleteEvent: (id: string) => void;
}

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export function ScheduleView({
  schedule,
  events,
  onAddSession,
  onDeleteSession,
  onAddEvent,
  onDeleteEvent,
}: ScheduleViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Jadwal &amp; Kalender Akademik
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Susun jadwal mengajar mingguan dan kelola seluruh agenda sekolah dalam satu tampilan.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAddEvent(TODAY_ISO)}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agenda Baru
          </button>
          <button
            type="button"
            onClick={onAddSession}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Jadwal
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Weekly schedule list */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {DAYS.map((day) => {
            const sessions = schedule
              .filter((s) => s.day === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const isToday = day === TODAY_DAY_NAME;

            return (
              <div key={day} className="p-4 sm:p-5">
                <div className="flex items-center justify-between pb-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-[15px] font-semibold text-slate-900">
                      {day}
                    </h2>
                    {isToday && (
                      <span className="text-[12px] font-medium text-blue-700">· Hari ini</span>
                    )}
                  </div>
                  <span className="text-[12px] text-slate-400 tabular-nums">
                    {sessions.length} sesi
                  </span>
                </div>

                {sessions.length === 0 ? (
                  <p className="text-[13px] text-slate-400">Tidak ada jam mengajar.</p>
                ) : (
                  <div className="space-y-2.5">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-start justify-between gap-3 rounded-lg bg-slate-50/80 px-3.5 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="inline-flex items-center gap-1 font-mono text-[12px] font-medium text-slate-700 tabular-nums">
                              <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              {s.startTime}–{s.endTime}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-[13px] font-semibold text-slate-900">
                              {s.className}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-[13px] text-slate-700">{s.subject}</span>
                          </div>
                          <p className="mt-1 text-[12px] text-slate-500">
                            {s.topic} · {s.room}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          aria-label={`Hapus jadwal ${s.className} hari ${day}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Full calendar panel */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 pb-4 mb-4 border-b border-slate-100">
            Kalender Akademik
          </h2>
          <AcademicCalendar
            events={events}
            onAddEvent={(date) => onAddEvent(date)}
            onDeleteEvent={onDeleteEvent}
          />
        </div>
      </div>
    </div>
  );
}
