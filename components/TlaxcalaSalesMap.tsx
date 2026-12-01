'use client';

import { useMemo, useState } from 'react';

export interface ZoneSalesItem {
  zone: string;
  lat: number;
  lng: number;
  total_sales: number;
  total_revenue: number;
}

export interface TlaxcalaSalesMapProps {
  zones: ZoneSalesItem[];
  showValues?: boolean;
  selectedZone?: string | null;
  onSelectZone?: (zoneName: string | null) => void;
}

// Proyección suave de coordenadas (lat, lng) de Tlaxcala hacia espacio SVG (viewBox 0 0 600 420)
const LAT_MIN = 19.12;
const LAT_MAX = 19.68;
const LNG_MIN = -98.68;
const LNG_MAX = -97.62;

function projectToSvg(lat: number, lng: number) {
  const rawX = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 500 + 50;
  const rawY = 380 - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 340;
  return {
    x: Math.max(70, Math.min(530, rawX)),
    y: Math.max(55, Math.min(365, rawY)),
  };
}

// Silueta dibujada estilizada del estado de Tlaxcala en coordenadas SVG
const TLAXCALA_SILHOUETTE_PATH =
  'M 96 142 C 135 112, 195 98, 255 104 C 315 110, 365 132, 425 148 C 475 162, 515 198, 505 245 C 495 288, 445 318, 390 332 C 330 346, 265 352, 205 335 C 148 318, 102 278, 86 232 C 74 198, 72 162, 96 142 Z';

const SUB_REGIONS_DECOR = [
  { x: 185, y: 155, r: 46 },
  { x: 295, y: 175, r: 54 },
  { x: 405, y: 215, r: 58 },
  { x: 255, y: 255, r: 50 },
  { x: 345, y: 285, r: 44 },
];

export default function TlaxcalaSalesMap({
  zones,
  showValues = true,
  selectedZone = null,
  onSelectZone,
}: TlaxcalaSalesMapProps) {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  const maxRevenue = useMemo(
    () => Math.max(...zones.map((z) => z.total_revenue), 1),
    [zones]
  );

  const plottedZones = useMemo(() => {
    return zones.map((z, idx) => {
      const { x, y } = projectToSvg(z.lat, z.lng);
      const ratio = Math.max(0.15, z.total_revenue / maxRevenue);
      const radius = 14 + ratio * 22;
      return {
        ...z,
        x,
        y,
        ratio,
        radius,
        key: `${z.zone}-${idx}`,
      };
    });
  }, [zones, maxRevenue]);

  const activeName = hoveredZone || selectedZone;
  const activeZoneData = plottedZones.find((z) => z.zone === activeName) || null;

  return (
    <div className="relative w-full h-[380px] rounded-2xl overflow-hidden border border-pink-100 bg-gradient-to-br from-[#fff9fc] via-[#fdf4ff] to-[#f8fafc] select-none">
      {/* Etiqueta superior izquierda */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-white/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-pink-100 shadow-sm">
        <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-pink-500" />
        <span className="text-[11px] font-extrabold text-slate-800 tracking-tight">
          Mapa Ilustrado • Tlaxcala
        </span>
      </div>

      {/* Tarjeta flotante de detalle al pasar el cursor o seleccionar */}
      {activeZoneData && (
        <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-fuchsia-200 shadow-lg text-xs max-w-[250px]">
          <div className="flex items-center justify-between gap-3">
            <span className="font-black text-slate-900">{activeZoneData.zone}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-50 text-fuchsia-700">
              {Math.round((activeZoneData.total_revenue / maxRevenue) * 100)}%
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Ventas:{' '}
            <strong
              className={`text-fuchsia-600 ${
                !showValues ? 'filter blur-sm select-none text-slate-300' : ''
              }`}
            >
              ${activeZoneData.total_revenue.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </p>
          <p className="text-[11px] text-slate-500">
            Operaciones: <strong className="text-slate-800">{activeZoneData.total_sales}</strong>
          </p>
        </div>
      )}

      <svg
        viewBox="0 0 600 420"
        className="w-full h-full"
        role="img"
        aria-label="Mapa estilizado de ventas por zona en Tlaxcala"
      >
        <defs>
          <pattern id="tlaxcalaGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="#f3e8ff"
              strokeWidth="0.8"
            />
          </pattern>

          <linearGradient id="stateFillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#fdf2f8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#fae8ff" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="hotZoneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c026d3" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>

          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Fondo con cuadrícula suave */}
        <rect width="600" height="420" fill="url(#tlaxcalaGrid)" />

        {/* Sombra suave detrás de la silueta */}
        <path
          d={TLAXCALA_SILHOUETTE_PATH}
          transform="translate(0, 6)"
          fill="#f5d0fe"
          opacity="0.35"
        />

        {/* Contorno principal dibujado de Tlaxcala */}
        <path
          d={TLAXCALA_SILHOUETTE_PATH}
          fill="url(#stateFillGrad)"
          stroke="#d946ef"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Subdivisiones ilustrativas internas */}
        {SUB_REGIONS_DECOR.map((reg, i) => (
          <circle
            key={i}
            cx={reg.x}
            cy={reg.y}
            r={reg.r}
            fill="#fae8ff"
            fillOpacity="0.28"
            stroke="#e879f9"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        ))}

        {/* Zonas con ventas */}
        {plottedZones.map((z) => {
          const isHighlighted = activeName === z.zone;
          return (
            <g
              key={z.key}
              transform={`translate(${z.x}, ${z.y})`}
              className="cursor-pointer transition-transform duration-200"
              onMouseEnter={() => setHoveredZone(z.zone)}
              onMouseLeave={() => setHoveredZone(null)}
              onClick={() =>
                onSelectZone?.(selectedZone === z.zone ? null : z.zone)
              }
            >
              {/* Halo exterior suave */}
              <circle
                r={z.radius + 10}
                fill="#e879f9"
                opacity={isHighlighted ? 0.34 : 0.16}
                filter="url(#softGlow)"
              />

              {/* Anillo punteado */}
              <circle
                r={z.radius + 4}
                fill="none"
                stroke="#c026d3"
                strokeWidth={isHighlighted ? 1.8 : 1.1}
                strokeDasharray="3 3"
                opacity="0.75"
              />

              {/* Círculo principal de la zona */}
              <circle
                r={z.radius}
                fill="url(#hotZoneGrad)"
                stroke="#ffffff"
                strokeWidth="2.5"
              />

              {/* Número de ventas dentro del círculo */}
              <text
                textAnchor="middle"
                dy="0.35em"
                fill="#ffffff"
                fontSize={z.radius >= 20 ? '11' : '9.5'}
                fontWeight="800"
              >
                {z.total_sales}
              </text>

              {/* Etiqueta limpia del nombre de la zona */}
              <g transform={`translate(0, ${z.radius + 15})`}>
                <rect
                  x={-Math.max(32, z.zone.length * 3.4)}
                  y={-8}
                  width={Math.max(64, z.zone.length * 6.8)}
                  height={16}
                  rx={8}
                  fill="#ffffff"
                  fillOpacity="0.92"
                  stroke="#f5d0fe"
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  dy="0.32em"
                  fill="#334155"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {z.zone}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}