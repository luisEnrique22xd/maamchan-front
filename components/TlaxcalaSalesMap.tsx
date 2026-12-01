'use client';

import { useMemo, useState } from 'react';

export interface ZoneSalesItem {
  zone: string;
  lat?: number;
  lng?: number;
  total_sales: number;
  total_revenue: number;
}

export interface GeoJsonFeature {
  type?: string;
  properties?: Record<string, any>;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: any;
  };
}

export interface GeoJsonCollection {
  type: string;
  features: GeoJsonFeature[];
}

export interface TlaxcalaSalesMapProps {
  zones: ZoneSalesItem[];
  showValues?: boolean;
  selectedZone?: string | null;
  onSelectZone?: (zoneName: string | null) => void;
  geoJsonData?: GeoJsonCollection | null;
}

const CP_RANGES_TO_MUNICIPALITY: Array<{
  from: number;
  to: number;
  municipality: string;
}> = [
  { from: 90000, to: 90119, municipality: 'Tlaxcala' },
  { from: 90120, to: 90134, municipality: 'Ixtacuixtla de Mariano Matamoros' },
  { from: 90135, to: 90139, municipality: 'Santa Ana Nopalucan' },
  { from: 90140, to: 90159, municipality: 'Panotla' },
  { from: 90160, to: 90179, municipality: 'Totolac' },
  { from: 90180, to: 90192, municipality: 'Tepeyanco' },
  { from: 90193, to: 90194, municipality: 'Santa Isabel Xiloxoxtla' },
  { from: 90195, to: 90199, municipality: 'San Juan Huactzinco' },
  { from: 90200, to: 90229, municipality: 'Calpulalpan' },
  { from: 90230, to: 90234, municipality: 'Sanctórum de Lázaro Cárdenas' },
  { from: 90235, to: 90239, municipality: 'Benito Juárez' },
  { from: 90240, to: 90249, municipality: 'Hueyotlipan' },
  { from: 90250, to: 90279, municipality: 'Tlaxco' },
  { from: 90280, to: 90289, municipality: 'Nanacamilpa de Mariano Arista' },
  { from: 90290, to: 90299, municipality: 'Españita' },
  { from: 90300, to: 90409, municipality: 'Apizaco' },
  { from: 90410, to: 90419, municipality: 'Atlangatepec' },
  { from: 90420, to: 90429, municipality: 'Muñoz de Domingo Arenas' },
  { from: 90430, to: 90439, municipality: 'Tetla de la Solidaridad' },
  { from: 90440, to: 90444, municipality: 'Xaltocan' },
  { from: 90445, to: 90449, municipality: 'San Lucas Tecopilco' },
  { from: 90450, to: 90459, municipality: 'Yauhquemehcan' },
  { from: 90460, to: 90479, municipality: 'Xaloztoc' },
  { from: 90480, to: 90489, municipality: 'Tocatlán' },
  { from: 90490, to: 90494, municipality: 'Tzompantepec' },
  { from: 90495, to: 90499, municipality: 'San José Teacalco' },
  { from: 90500, to: 90539, municipality: 'Huamantla' },
  { from: 90540, to: 90544, municipality: 'Terrenate' },
  { from: 90545, to: 90546, municipality: 'Lázaro Cárdenas' },
  { from: 90547, to: 90549, municipality: 'Emiliano Zapata' },
  { from: 90550, to: 90559, municipality: 'Atltzayanca' },
  { from: 90560, to: 90569, municipality: 'Cuapiaxtla' },
  { from: 90570, to: 90579, municipality: 'El Carmen Tequexquitla' },
  { from: 90580, to: 90589, municipality: 'Ixtenco' },
  { from: 90590, to: 90599, municipality: 'Ziltlaltépec de Trinidad Sánchez Santos' },
  { from: 90600, to: 90619, municipality: 'Apetatitlán de Antonio Carvajal' },
  { from: 90620, to: 90639, municipality: 'Amaxac de Guerrero' },
  { from: 90640, to: 90659, municipality: 'Santa Cruz Tlaxcala' },
  { from: 90660, to: 90669, municipality: 'Cuaxomulco' },
  { from: 90670, to: 90699, municipality: 'Contla de Juan Cuamatzi' },
  { from: 90700, to: 90709, municipality: 'Tepetitla de Lardizábal' },
  { from: 90710, to: 90724, municipality: 'Natívitas' },
  { from: 90725, to: 90729, municipality: 'Santa Apolonia Teacalco' },
  { from: 90730, to: 90735, municipality: 'Tetlatlahuca' },
  { from: 90736, to: 90737, municipality: 'San Damián Texóloc' },
  { from: 90738, to: 90739, municipality: 'San Jerónimo Zacualpan' },
  { from: 90740, to: 90759, municipality: 'Zacatelco' },
  { from: 90760, to: 90769, municipality: 'San Lorenzo Axocomanitla' },
  { from: 90770, to: 90779, municipality: 'Santa Catarina Ayometla' },
  { from: 90780, to: 90789, municipality: 'Xicohtzinco' },
  { from: 90790, to: 90799, municipality: 'Papalotla de Xicohténcatl' },
  { from: 90800, to: 90829, municipality: 'Chiautempan' },
  { from: 90830, to: 90842, municipality: 'La Magdalena Tlaltelulco' },
  { from: 90843, to: 90849, municipality: 'San Francisco Tetlanohcan' },
  { from: 90850, to: 90859, municipality: 'Teolocholco' },
  { from: 90860, to: 90866, municipality: 'Acuamanala de Miguel Hidalgo' },
  { from: 90867, to: 90869, municipality: 'Santa Cruz Quilehtla' },
  { from: 90870, to: 90879, municipality: 'Mazatecochco de José María Morelos' },
  { from: 90880, to: 90889, municipality: 'Tenancingo' },
  { from: 90890, to: 90999, municipality: 'San Pablo del Monte' },
];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function resolveMunicipality(feat: GeoJsonFeature): string | null {
  const p = feat.properties || {};
  const directName =
    p.NOMGEO || p.NOM_MUN || p.municipio || p.MUNICIPIO || p.name || p.NOMBRE;
  if (typeof directName === 'string' && directName.trim()) {
    return directName.trim();
  }

  const cpNum = Number(p.d_codigo);
  if (!Number.isNaN(cpNum) && cpNum > 0) {
    const found = CP_RANGES_TO_MUNICIPALITY.find(
      (r) => cpNum >= r.from && cpNum <= r.to
    );
    if (found) return found.municipality;
    return `CP ${cpNum}`;
  }

  return null;
}

function collectCoords(geometry: GeoJsonFeature['geometry'], out: number[][]) {
  if (!geometry || !geometry.coordinates) return;
  if (geometry.type === 'Polygon') {
    for (const ring of geometry.coordinates) {
      for (const coord of ring) {
        if (Array.isArray(coord) && coord.length >= 2) out.push(coord);
      }
    }
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      for (const ring of poly) {
        for (const coord of ring) {
          if (Array.isArray(coord) && coord.length >= 2) out.push(coord);
        }
      }
    }
  }
}

export default function TlaxcalaSalesMap({
  zones,
  showValues = true,
  selectedZone = null,
  onSelectZone,
  geoJsonData = null,
}: TlaxcalaSalesMapProps) {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  const features = geoJsonData?.features || [];

  const bounds = useMemo(() => {
    const coords: number[][] = [];
    for (const f of features) {
      collectCoords(f.geometry, coords);
    }
    if (coords.length === 0) {
      return { minLng: -98.71, maxLng: -97.61, minLat: 19.1, maxLat: 19.7 };
    }
    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const [lng, lat] of coords) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    return { minLng, maxLng, minLat, maxLat };
  }, [features]);

  // Agrupa todos los polígonos de CPs dentro de su municipio correspondiente
  const municipalityPaths = useMemo(() => {
    const width = 700;
    const height = 460;
    const padX = 48;
    const padY = 38;

    const spanLng = Math.max(bounds.maxLng - bounds.minLng, 0.0001);
    const spanLat = Math.max(bounds.maxLat - bounds.minLat, 0.0001);

    const cosLat = Math.cos((19.35 * Math.PI) / 180);
    const geoW = spanLng * cosLat;
    const geoH = spanLat;

    const scale = Math.min((width - padX * 2) / geoW, (height - padY * 2) / geoH);
    const drawnW = geoW * scale;
    const drawnH = geoH * scale;
    const offsetX = (width - drawnW) / 2;
    const offsetY = (height - drawnH) / 2;

    const project = (lng: number, lat: number) => {
      const x = offsetX + (lng - bounds.minLng) * cosLat * scale;
      const y = offsetY + (bounds.maxLat - lat) * scale;
      return [x, y];
    };

    const ringToD = (ring: number[][]) =>
      ring
        .map((c, idx) => {
          const [x, y] = project(c[0], c[1]);
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ') + ' Z';

    const grouped = new Map<string, { name: string; paths: string[] }>();

    features.forEach((feat, idx) => {
      const munName = resolveMunicipality(feat) || `Zona ${idx + 1}`;
      const normKey = normalizeText(munName);

      let d = '';
      if (feat.geometry?.type === 'Polygon') {
        d = (feat.geometry.coordinates || []).map(ringToD).join(' ');
      } else if (feat.geometry?.type === 'MultiPolygon') {
        d = (feat.geometry.coordinates || [])
          .map((poly: number[][][]) => poly.map(ringToD).join(' '))
          .join(' ');
      }
      if (!d) return;

      const current = grouped.get(normKey);
      if (current) {
        current.paths.push(d);
      } else {
        grouped.set(normKey, { name: munName, paths: [d] });
      }
    });

    return Array.from(grouped.entries()).map(([key, item]) => ({
      key,
      name: item.name,
      d: item.paths.join(' '),
    }));
  }, [features, bounds]);

  const salesMap = useMemo(() => {
    const map = new Map<string, ZoneSalesItem>();
    for (const z of zones) {
      map.set(normalizeText(z.zone), z);
    }
    return map;
  }, [zones]);

  const maxRevenue = useMemo(
    () => Math.max(...zones.map((z) => z.total_revenue), 1),
    [zones]
  );

  const activeName = hoveredZone || selectedZone;
  const activeItem = activeName
    ? salesMap.get(normalizeText(activeName)) || {
        zone: activeName,
        total_sales: 0,
        total_revenue: 0,
      }
    : null;

  return (
    <div className="relative w-full h-[410px] rounded-2xl overflow-hidden border border-pink-100 bg-gradient-to-b from-[#e2e8f0] via-[#cbd5e1] to-[#94a3b8] select-none">
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/70 shadow-sm">
        <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-pink-500" />
        <span className="text-[11px] font-extrabold tracking-wide text-slate-800 uppercase">
          Tlaxcala • Municipios ({municipalityPaths.length})
        </span>
      </div>

      <div className="absolute top-3 right-3 z-10 hidden sm:flex items-center gap-1.5 bg-white/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/60 text-[10px] font-bold text-slate-600">
        <span>Menor</span>
        <span className="w-3 h-3 rounded bg-[#f8fafc] border border-slate-300" />
        <span className="w-3 h-3 rounded bg-[#f5d0fe]" />
        <span className="w-3 h-3 rounded bg-[#e879f9]" />
        <span className="w-3 h-3 rounded bg-[#c026d3]" />
        <span>Mayor venta</span>
      </div>

      {activeItem && (
        <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-fuchsia-200 shadow-xl text-xs min-w-[230px]">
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
            Tickets: <strong className="text-slate-900">{activeItem.total_sales}</strong>
          </p>
        </div>
      )}

      <svg
        viewBox="0 0 700 460"
        className="w-full h-full"
        role="img"
        aria-label="Mapa de Tlaxcala agrupado por municipios"
      >
        <defs>
          <filter id="tlaxcalaExtrusion" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow
              dx="0"
              dy="11"
              stdDeviation="8"
              floodColor="#0f172a"
              floodOpacity="0.42"
            />
          </filter>
        </defs>

        {municipalityPaths.length > 0 ? (
          <g>
            {/* Capa inferior para efecto de relieve y sombra */}
            <g transform="translate(0, 10)" filter="url(#tlaxcalaExtrusion)">
              {municipalityPaths.map((mun) => (
                <path
                  key={`extrude-${mun.key}`}
                  d={mun.d}
                  fill="#475569"
                  stroke="#475569"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              ))}
            </g>

            {/* Capa superior agrupada por municipio */}
            <g>
              {municipalityPaths.map((mun) => {
                const match = salesMap.get(mun.key);
                const revenue = match?.total_revenue || 0;
                const ratio = revenue > 0 ? Math.min(1, revenue / maxRevenue) : 0;
                const isSelected =
                  activeName && normalizeText(activeName) === mun.key;

                let fill = '#f8fafc';
                if (revenue > 0) {
                  if (ratio >= 0.66) fill = '#c026d3';
                  else if (ratio >= 0.33) fill = '#e879f9';
                  else fill = '#f5d0fe';
                }
                if (isSelected) {
                  fill = '#db2777';
                }

                return (
                  <path
                    key={`mun-${mun.key}`}
                    d={mun.d}
                    fill={fill}
                    stroke={isSelected ? '#ffffff' : '#64748b'}
                    strokeWidth={isSelected ? '1.8' : '0.9'}
                    strokeLinejoin="round"
                    className="cursor-pointer transition-colors duration-150"
                    onMouseEnter={() => setHoveredZone(mun.name)}
                    onMouseLeave={() => setHoveredZone(null)}
                    onClick={() =>
                      onSelectZone?.(
                        selectedZone && normalizeText(selectedZone) === mun.key
                          ? null
                          : mun.name
                      )
                    }
                  />
                );
              })}
            </g>
          </g>
        ) : (
          <text
            x="350"
            y="230"
            textAnchor="middle"
            fill="#334155"
            fontSize="13"
            fontWeight="700"
          >
            Cargando municipios de Tlaxcala...
          </text>
        )}
      </svg>
    </div>
  );
}