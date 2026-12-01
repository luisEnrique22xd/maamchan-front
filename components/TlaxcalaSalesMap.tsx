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
  // Opcional: pasa aquí el GeoJSON de los 60 municipios de Tlaxcala si lo tienes en public/ o lib/
  geoJsonData?: {
    type: string;
    features: Array<{
      properties?: { NOMGEO?: string; name?: string; zone?: string };
      geometry: {
        type: 'Polygon' | 'MultiPolygon';
        coordinates: any;
      };
    }>;
  } | null;
}

// Bounding box aproximado del estado de Tlaxcala para proyectar lng/lat a viewBox="0 0 700 460"
const MIN_LNG = -98.71;
const MAX_LNG = -97.61;
const MIN_LAT = 19.10;
const MAX_LAT = 19.70;

function projectPoint(lng: number, lat: number) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 620 + 40;
  const y = 420 - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * 380;
  return [x, y];
}

function ringToPath(ring: number[][]): string {
  if (!ring || ring.length === 0) return '';
  return ring
    .map((coord, idx) => {
      const [x, y] = projectPoint(coord[0], coord[1]);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ') + ' Z';
}

function geometryToPath(geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: any }): string {
  if (!geometry) return '';
  if (geometry.type === 'Polygon') {
    return (geometry.coordinates || []).map(ringToPath).join(' ');
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates || [])
      .map((poly: number[][][]) => poly.map(ringToPath).join(' '))
      .join(' ');
  }
  return '';
}

export default function TlaxcalaSalesMap({
  zones,
  showValues = true,
  selectedZone = null,
  onSelectZone,
  geoJsonData = null,
}: TlaxcalaSalesMapProps) {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  const salesByName = useMemo(() => {
    const map = new Map<string, ZoneSalesItem>();
    for (const z of zones) {
      map.set(z.zone.trim().toLowerCase(), z);
    }
    return map;
  }, [zones]);

  const maxRevenue = useMemo(
    () => Math.max(...zones.map((z) => z.total_revenue), 1),
    [zones]
  );

  const activeName = hoveredZone || selectedZone;
  const activeItem = activeName
    ? salesByName.get(activeName.trim().toLowerCase()) ||
      zones.find((z) => z.zone === activeName) ||
      null
    : null;

  const features = geoJsonData?.features || [];

  return (
    <div className="relative w-full h-[400px] rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-b from-[#d9d9d9] via-[#bdbdbd] to-[#a6a6a6] select-none">
      {/* Encabezado sutil tipo mapa */}
      <div className="absolute top-3 left-3 z-10 bg-white/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/60 shadow-sm">
        <span className="text-[11px] font-extrabold tracking-wide text-slate-800 uppercase">
          Tlaxcala • Municipios y Zonas
        </span>
      </div>

      {/* Tarjeta flotante al pasar el cursor o seleccionar */}
      {activeItem && (
        <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-fuchsia-200 shadow-xl text-xs min-w-[210px]">
          <p className="font-black text-slate-900">{activeItem.zone}</p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Ventas:{' '}
            <strong
              className={`text-fuchsia-600 ${
                !showValues ? 'filter blur-sm select-none text-slate-300' : ''
              }`}
            >
              ${activeItem.total_revenue.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </p>
          <p className="text-[11px] text-slate-600">
            Operaciones: <strong className="text-slate-900">{activeItem.total_sales}</strong>
          </p>
        </div>
      )}

      <svg
        viewBox="0 0 700 460"
        className="w-full h-full"
        role="img"
        aria-label="Mapa de Tlaxcala con relieve y municipios"
      >
        <defs>
          <filter id="extrusionShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#1e293b" floodOpacity="0.38" />
          </filter>
        </defs>

        {features.length > 0 ? (
          <g>
            {/* Capa inferior desplazada para efecto de grosor/relieve 3D y sombra */}
            <g transform="translate(0, 10)" filter="url(#extrusionShadow)">
              {features.map((feat, i) => {
                const d = geometryToPath(feat.geometry);
                return (
                  <path
                    key={`base-${i}`}
                    d={d}
                    fill="#64748b"
                    stroke="#64748b"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                );
              })}
            </g>

            {/* Capa superior con los municipios y su intensidad de ventas */}
            <g>
              {features.map((feat, i) => {
                const name =
                  feat.properties?.NOMGEO ||
                  feat.properties?.name ||
                  feat.properties?.zone ||
                  `Municipio ${i + 1}`;
                const match = salesByName.get(name.trim().toLowerCase());
                const revenue = match?.total_revenue || 0;
                const ratio = revenue > 0 ? Math.min(1, revenue / maxRevenue) : 0;
                const isSelected =
                  activeName?.trim().toLowerCase() === name.trim().toLowerCase();

                let fill = '#f8fafc'; // Base clara similar al relieve blanco de referencia
                if (revenue > 0) {
                  if (ratio >= 0.66) fill = '#c026d3';
                  else if (ratio >= 0.33) fill = '#e879f9';
                  else fill = '#f5d0fe';
                }
                if (isSelected) {
                  fill = '#db2777';
                }

                const d = geometryToPath(feat.geometry);
                return (
                  <path
                    key={`top-${i}`}
                    d={d}
                    fill={fill}
                    stroke={isSelected ? '#ffffff' : '#94a3b8'}
                    strokeWidth={isSelected ? '1.8' : '0.85'}
                    strokeLinejoin="round"
                    className="cursor-pointer transition-colors duration-200"
                    onMouseEnter={() => setHoveredZone(name)}
                    onMouseLeave={() => setHoveredZone(null)}
                    onClick={() =>
                      onSelectZone?.(selectedZone === name ? null : name)
                    }
                  />
                );
              })}
            </g>
          </g>
        ) : (
          <g className="text-slate-700">
            <text
              x="350"
              y="220"
              textAnchor="middle"
              fill="#334155"
              fontSize="14"
              fontWeight="700"
            >
              Conecta el GeoJSON de municipios de Tlaxcala para dibujar los límites
            </text>
            <text
              x="350"
              y="244"
              textAnchor="middle"
              fill="#475569"
              fontSize="12"
            >
              Pasa `geoJsonData` (60 municipios de Tlaxcala) a TlaxcalaSalesMap
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}