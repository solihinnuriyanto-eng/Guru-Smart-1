import { useState } from 'react';

interface AttendanceDayStat {
  label: string;
  date: string;
  percentage: number;
  present: number;
  total: number;
}

interface AttendanceChartProps {
  data: AttendanceDayStat[];
}

export function AttendanceChart({ data }: AttendanceChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const active = hoveredIndex !== null ? data[hoveredIndex] : data[data.length - 1];

  const chartHeight = 164;
  const barAreaTop = 20;
  const barAreaHeight = 114;
  const gridTicks = [100, 75, 50, 25, 0];

  return (
    <div className="space-y-4">
      {/* Inline selected-day summary */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
        <p className="text-slate-600">
          {active ? (
            <>
              <span className="font-semibold text-slate-900">{active.label}</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums font-mono text-slate-900 font-medium">
                {active.present}/{active.total}
              </span>{' '}
              siswa hadir ({active.percentage.toFixed(1).replace('.', ',')}%)
            </>
          ) : (
            'Belum ada data presensi minggu ini'
          )}
        </p>
        <span className="text-xs text-slate-400">14 – 19 Des 2026</span>
      </div>

      {/* Crisp inline SVG bar chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 460 ${chartHeight}`}
          className="w-full h-auto min-w-[300px]"
          role="img"
          aria-label="Grafik persentase kehadiran siswa Senin sampai Jumat"
        >
          {/* Horizontal hairline gridlines */}
          {gridTicks.map((tick) => {
            const y = barAreaTop + ((100 - tick) / 100) * barAreaHeight;
            return (
              <g key={tick}>
                <line
                  x1="38"
                  x2="448"
                  y1={y}
                  y2={y}
                  stroke={tick === 0 ? '#CBD5E1' : '#E2E8F0'}
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x="30"
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[11px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {data.map((item, idx) => {
            const slotWidth = (448 - 48) / Math.max(data.length, 1);
            const barWidth = Math.min(44, slotWidth * 0.52);
            const x = 48 + idx * slotWidth + (slotWidth - barWidth) / 2;
            const barH = Math.max(4, (item.percentage / 100) * barAreaHeight);
            const y = barAreaTop + barAreaHeight - barH;
            const isHighlighted =
              hoveredIndex === idx || (hoveredIndex === null && idx === data.length - 1);

            return (
              <g
                key={item.date}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {/* Hit area for easy hover */}
                <rect
                  x={48 + idx * slotWidth}
                  y={barAreaTop}
                  width={slotWidth}
                  height={barAreaHeight + 28}
                  fill="transparent"
                />
                {/* Bar background track */}
                <rect
                  x={x}
                  y={barAreaTop}
                  width={barWidth}
                  height={barAreaHeight}
                  rx="6"
                  fill="#F1F5F9"
                />
                {/* Active data bar */}
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx="6"
                  fill={isHighlighted ? '#2563EB' : '#0C192F'}
                  fillOpacity={isHighlighted ? 1 : 0.78}
                  style={{ transition: 'fill 150ms ease, fill-opacity 150ms ease' }}
                />
                {/* Value label above bar */}
                <text
                  x={x + barWidth / 2}
                  y={Math.max(12, y - 6)}
                  textAnchor="middle"
                  className={isHighlighted ? 'fill-blue-700 font-semibold' : 'fill-slate-500'}
                  style={{ fontSize: '10.5px', fontFamily: 'var(--font-mono)' }}
                >
                  {Math.round(item.percentage)}%
                </text>
                {/* Day label */}
                <text
                  x={x + barWidth / 2}
                  y={barAreaTop + barAreaHeight + 20}
                  textAnchor="middle"
                  className={isHighlighted ? 'fill-slate-900 font-semibold' : 'fill-slate-500'}
                  style={{ fontSize: '12px', fontFamily: 'var(--font-sans)' }}
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
