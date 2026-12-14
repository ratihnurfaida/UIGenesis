import React, { useState } from 'react';

export const DoughnutChartCard: React.FC = () => {
  const [hovered, setHovered] = useState<'loyal' | 'new' | null>(null);

  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const loyalPercent = 75;
  const loyalDash = (loyalPercent / 100) * circumference;
  const newDash = circumference - loyalDash;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-6 py-10 shadow-xs">
      <div className="flex flex-col items-center justify-center">
        <div className="relative h-48 w-48">
          {/* Top-right 25% gray quadrant (#e9ecef), remaining 75% solid cobalt blue (#0A58CA) */}
          <svg
            viewBox="0 0 200 200"
            className="h-full w-full"
            role="img"
            aria-label="Diagram donat retensi klien 75 persen"
          >
            {/* 75% blue segment starting at 3 o'clock (0 deg) going clockwise 270 deg to 12 o'clock */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#0A58CA"
              strokeWidth={hovered === 'loyal' ? 38 : 34}
              strokeDasharray={`${loyalDash} ${newDash}`}
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setHovered('loyal')}
              onMouseLeave={() => setHovered(null)}
            />
            {/* 25% gray segment starting at 12 o'clock (-90 deg) going clockwise 90 deg to 3 o'clock */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#e9ecef"
              strokeWidth={hovered === 'new' ? 38 : 34}
              strokeDasharray={`${newDash} ${loyalDash}`}
              transform="rotate(-90 100 100)"
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setHovered('new')}
              onMouseLeave={() => setHovered(null)}
            />
          </svg>

          {hovered && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="font-display text-xl font-bold text-[#141f2e] tabular-nums">
                {hovered === 'new' ? '25%' : '75%'}
              </span>
            </div>
          )}
        </div>

        <p className="mt-6 max-w-sm text-center text-sm leading-relaxed text-[#6c757d]">
          75% klien telah menggunakan layanan untuk lebih dari satu dekade secara
          konsisten.
        </p>
      </div>
    </div>
  );
};

interface LinePoint {
  label: string;
  value: number;
}

const LINE_POINTS: LinePoint[] = [
  { label: 'First', value: 6 },
  { label: 'Second', value: 12 },
  { label: 'Third', value: 9 },
  { label: 'Fourth', value: 16 },
  { label: 'Fifth', value: 22 },
];

export const LineChartCard: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const width = 420;
  const height = 220;
  const padX = 40;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const maxY = 25;

  const coords = LINE_POINTS.map((p, idx) => {
    const x = padX + (idx / (LINE_POINTS.length - 1)) * plotW;
    const y = padTop + plotH - (p.value / maxY) * plotH;
    return { ...p, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 md:p-8 shadow-xs">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Grafik garis pertumbuhan year-over-year"
      >
        {/* Horizontal gridlines */}
        {[0, 5, 10, 15, 20, 25].map((tick) => {
          const y = padTop + plotH - (tick / maxY) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#dee2e6"
                strokeWidth="1"
              />
              <text
                x={padX - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-[#495057] text-[11px] tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Vertical gridlines */}
        {coords.map((pt) => (
          <line
            key={`v-${pt.label}`}
            x1={pt.x}
            y1={padTop}
            x2={pt.x}
            y2={padTop + plotH}
            stroke="#e9ecef"
            strokeWidth="1"
          />
        ))}

        {/* Blue Line */}
        <path
          d={linePath}
          fill="none"
          stroke="#0A58CA"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Points & X-axis labels */}
        {coords.map((pt, idx) => {
          const isActive = activeIdx === idx;
          return (
            <g
              key={pt.label}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 5.5 : 3.5}
                fill="#0A58CA"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              {isActive && (
                <text
                  x={pt.x}
                  y={pt.y - 10}
                  textAnchor="middle"
                  className="fill-[#0A58CA] text-[11px] font-bold tabular-nums"
                >
                  {pt.value}
                </text>
              )}
              <text
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                className={`text-[11px] ${
                  isActive ? 'fill-[#0A58CA] font-semibold' : 'fill-[#495057]'
                }`}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      <p className="mt-5 text-center text-sm leading-relaxed text-[#6c757d]">
        Pertumbuhan year-over-year yang stabil didorong oleh peningkatan produk secara
        berkelanjutan.
      </p>
    </div>
  );
};
