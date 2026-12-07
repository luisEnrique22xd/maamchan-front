'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import TlaxcalaSalesMap, {
  type GeoJsonCollection,
  type ZoneSalesItem,
} from '@/components/TlaxcalaSalesMap';

interface Sale {
  id: number;
  seller_name: string;
  coordinator_name: string;
  customer_name: string;
  sale_type: string;
  total_amount: string;
  status: string;
  created_at: string;
}

interface DashboardSummary {
  user: {
    first_name: string;
    role_display: string;
  };
  kpis: {
    monthly_sales: string;
    accounts_receivable_total: string;
    accounts_receivable_count: string;
    pending_expedientes: number;
    active_sellers: number;
  };
  top_sellers: {
    name: string;
    team: string;
    sales: string;
  }[];
}

export interface CampaignData {
  id?: number;
  code?: string;
  name?: string;
  start_date?: string | null;
  end_date?: string | null;
  start_date_label?: string;
  end_date_label?: string;
  global_target?: number;
  total_real_sales?: number;
  total_real_orders?: number;
  progress_percentage: number;
  current_day: number;
  total_days: number;
  goal_orders: number;
  current_orders: number;
  new_clients_pct: number;
  reactivations_pct: number;
  resort_pct: number;
}



function DashboardZonesSection({ showValues = true }: { showValues?: boolean }) {
  const [zones, setZones] = useState<ZoneSalesItem[]>([]);
  const [geoJsonData, setGeoJsonData] = useState<GeoJsonCollection | null>(null);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [loadingZones, setLoadingZones] = useState(true);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [zoneRes, geoRes] = await Promise.all([
          api.get('/sales/sales/zone-report/').catch(() => ({ data: { zones: [] } })),
          fetch('/29-Tlax.geojson').then((r) => (r.ok ? r.json() : null)),
        ]);

        setZones(Array.isArray(zoneRes.data?.zones) ? zoneRes.data.zones : []);
        if (geoRes?.features) {
          setGeoJsonData(geoRes);
        }
      } catch (err) {
        console.error('Error al cargar mapa de Tlaxcala:', err);
      } finally {
        setLoadingZones(false);
      }
    };
    loadAll();
  }, []);

  const topRevenue = Math.max(...zones.map((z) => z.total_revenue), 1);

  return (
    <section className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xl shadow-pink-500/5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-slate-900">
            Ventas por Zona — Estado de Tlaxcala
          </h2>
          <p className="text-xs text-slate-500">
            Pasa el cursor o haz clic sobre un municipio para ver su volumen de ventas.
          </p>
        </div>
        <span className="text-[11px] font-bold px-3 py-1 rounded-xl bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-100 w-fit">
          {zones.length} {zones.length === 1 ? 'zona con ventas' : 'zonas con ventas'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2">
          {loadingZones ? (
            <div className="h-[410px] rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xs text-slate-400">
              Cargando mapa municipal de Tlaxcala...
            </div>
          ) : (
            <TlaxcalaSalesMap
              zones={zones}
              showValues={showValues}
              selectedZone={selectedZone}
              onSelectZone={setSelectedZone}
              geoJsonData={geoJsonData}
            />
          )}
        </div>

        <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Zonas con más ventas
          </h3>

          {zones.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Aún no hay ventas registradas por zona.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {zones.map((z, idx) => {
                const pct = Math.min(100, Math.round((z.total_revenue / topRevenue) * 100));
                const isSelected = selectedZone === z.zone;
                return (
                  <button
                    type="button"
                    key={`${z.zone}-${idx}`}
                    onClick={() => setSelectedZone(isSelected ? null : z.zone)}
                    className={`w-full text-left p-2.5 rounded-xl border transition space-y-1 ${
                      isSelected
                        ? 'bg-fuchsia-50/80 border-fuchsia-300'
                        : 'bg-white border-slate-100 hover:border-pink-200'
                    }`}
                  >
                    <div className="flex justify-between text-xs font-bold text-slate-800">
                      <span>
                        #{idx + 1} {z.zone}
                      </span>
                      <span
                        className={`text-fuchsia-600 transition-all duration-300 ${
                          !showValues ? 'filter blur-sm select-none text-slate-300' : ''
                        }`}
                      >
                        ${z.total_revenue.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>
                        {z.total_sales} {z.total_sales === 1 ? 'venta' : 'ventas'}
                      </span>
                      <span>{pct}% del máximo</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-fuchsia-600 to-pink-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<Sale[]>([]);
  const [campaignData, setCampaignData] = useState<CampaignData | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Estado para el Modo Privacidad (Oculto por defecto como pidió la administradora)
  const [showValues, setShowValues] = useState(false);
  const formatDateLiteral = (isoDate?: string | null) => {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate).trim());
  if (!match) return String(isoDate);
  const [, year, month, day] = match;
  return `${Number(day)}/${Number(month)}/${year}`;
};

  // Frases motivacionales dinámicas solicitadas
  const motivationalQuotes = [
    "¡Cada campaña es una nueva oportunidad para brillar y superar tus metas!",
    "La persistencia y el trabajo diario en campo construyen el éxito de tu red.",
    "¡Sigue adelante! Cada esfuerzo te acerca más al siguiente nivel de liderazgo.",
    "Un paso a la vez: tus metas están más cerca de lo que imaginas."
  ];
  const [currentQuote] = useState(() => motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // 1. Cargas principales independientes de las campañas
        const [summaryRes, salesRes] = await Promise.all([
          api.get('/sales/dashboard-summary/'),
          api.get('/sales/'),
        ]);

        setSummary(summaryRes.data);
        const salesData = Array.isArray(salesRes.data) ? salesRes.data : salesRes.data.results;
        setTransactions(salesData || []);

      } catch (error) {
        console.error('Error al cargar datos generales del dashboard:', error);
      }

      // 2. Petición de campañas totalmente aislada para que jamás rompa React
      try {
        const campaignRes = await api.get('/campaigns/active-campaign/');
        if (campaignRes.data && campaignRes.data.campaign) {
          setCampaignData(campaignRes.data.campaign);
        }
      } catch (campErr) {
        console.warn('Aviso: La campaña no pudo cargarse, usando respaldo local.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const kpis = [
    {
      title: 'Ventas del Mes',
      val: summary?.kpis.monthly_sales || '$0.00',
      tag: 'Corte al mes actual',
      color: 'border-fuchsia-500/30',
      href: '/dashboard/pos',
    },
    {
      title: 'Cuentas x Cobrar',
      val: summary?.kpis.accounts_receivable_total || '$0.00',
      tag: summary?.kpis.accounts_receivable_count || '0 cuentas',
      color: 'border-pink-500/30',
      href: '/dashboard/expediente?tab=deudas',
    },
    {
      title: 'Expedientes x Validar',
      val: summary?.kpis.pending_expedientes ?? 0,
      tag: 'Acción requerida',
      color: 'border-fuchsia-500/30',
      href: '/dashboard/expediente?tab=pendientes',
    },
    {
      title: 'Vendedoras Activas',
      val: summary?.kpis.active_sellers ?? 0,
      tag: 'En tu red de ventas',
      color: 'border-pink-500/30',
      href: '/dashboard/usuarios?estado=activas',
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'PAGADO':
      case 'COMPLETADO':
        return 'bg-emerald-100 text-emerald-800';
      case 'PENDIENTE':
        return 'bg-pink-100 text-pink-800';
      default:
        return 'bg-amber-100 text-amber-800';
    }
  };

  // Valores de respaldo por si está cargando
  const currentCampaign = campaignData || {
    name: 'Cargando Campaña...',
    current_day: 1,
    total_days: 21,
    progress_percentage: 0,
    goal_orders: 0,
    current_orders: 0,
    new_clients_pct: 0,
    reactivations_pct: 0,
    resort_pct: 0
  };

  // Generador dinámico de los bloques de días (ej. 21 días)
  const daysArray = Array.from({ length: currentCampaign.total_days }, (_, i) => i + 1);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Banner Principal dinámico con Botón de Modo Privacidad */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-500 p-8 text-white shadow-2xl shadow-fuchsia-500/20">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold tracking-wider mb-3">
              Panel de Control General {summary?.user.role_display ? `• ${summary.user.role_display}` : ''}
            </span>
            <h1 className="text-3xl font-black tracking-tight">
              ¡Bienvenida de nuevo, {summary?.user.first_name || 'Usuaria'}!
            </h1>
            <p className="text-pink-100 text-sm mt-1 max-w-md">
              {currentQuote}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Botón de Alternar Privacidad (Ocultar/Mostrar Cifras) */}
            <button
              onClick={() => setShowValues(!showValues)}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-md font-bold px-4 py-3.5 rounded-2xl text-xs transition active:scale-95"
            >
              <span>{showValues ? '🙈 Ocultar Cifras' : '👁️ Mostrar Cifras'}</span>
            </button>

            <Link
              href="/dashboard/pos"
              className="inline-flex items-center justify-center bg-white text-fuchsia-700 hover:bg-pink-50 font-bold px-6 py-3.5 rounded-2xl text-sm transition shadow-lg hover:scale-105 active:scale-95"
            >
              ⚡ Registrar Venta Rápida
            </Link>
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
      </div>

      {/* Sección de Campaña (Nombre, Número de Día Actual y Cuadrícula de 21 Días) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tarjeta de Progreso de Campaña */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-pink-100 shadow-xl shadow-pink-500/5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-fuchsia-600 bg-pink-50 px-3 py-1 rounded-full">
                  {currentCampaign.start_date_label || formatDateLiteral(currentCampaign.start_date) || currentCampaign.name}
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2">Progreso de la Campaña Actual</h3>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Día en Curso</span>
                <span className="text-xl font-black text-fuchsia-600">
                  Día {currentCampaign.current_day} <span className="text-xs text-slate-400 font-normal">/ {currentCampaign.total_days}</span>
                </span>
              </div>
            </div>

            {/* Visualizador de Días (Bloques Estilo Calendario Chantal) */}
            <div className="space-y-2 mt-4">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
               <div>
                  <span>Fecha de Inicio (Día 1)</span>
                  <p className="text-xs font-extrabold text-slate-700 normal-case mt-0.5">
                    {currentCampaign.start_date_label || formatDateLiteral(currentCampaign.start_date)}
                  </p>
                </div>
                <div className="text-right">
                  <span>Fecha de Cierre (Día {currentCampaign.total_days})</span>
                  <p className="text-xs font-extrabold text-slate-700 normal-case mt-0.5">
                    {currentCampaign.end_date_label || formatDateLiteral(currentCampaign.end_date)}
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-7 sm:grid-cols-21 gap-1 py-1">
                {daysArray.map((day) => {
                  const isPassed = day < currentCampaign.current_day;
                  const isCurrent = day === currentCampaign.current_day;
                  return (
                    <div
                      key={day}
                      className={`h-6 rounded-lg flex items-center justify-center text-[10px] font-black transition-all ${
                        isCurrent
                          ? 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md scale-110 ring-2 ring-pink-300'
                          : isPassed
                          ? 'bg-fuchsia-100 text-fuchsia-700'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Barra de Progreso Visual con colores dinámicos */}
            <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden p-0.5 mt-6">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  currentCampaign.progress_percentage >= 100 
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500' 
                    : currentCampaign.progress_percentage >= 50 
                    ? 'bg-gradient-to-r from-fuchsia-600 to-pink-500' 
                    : 'bg-gradient-to-r from-amber-500 to-rose-500'
                }`} 
                style={{ width: `${Math.min(currentCampaign.progress_percentage, 100)}%` }}
              />
            </div>
            
            <div className="flex justify-between items-center mt-3 text-xs font-bold text-slate-600">
              <span>Pedidos actuales: <strong className="text-slate-900">{currentCampaign.current_orders}</strong> / Meta: {currentCampaign.goal_orders}</span>
              <span className="text-fuchsia-600">{currentCampaign.progress_percentage}% Completado</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-4 border-t border-slate-100 pt-3">
            💡 El último día de la campaña corresponde al cierre oficial de operaciones. ¡Sigue impulsando a tu equipo!
          </p>
        </div>

        {/* Desglose de Origen de Pedidos (Nuevas, Reactivaciones, Resurtidos) */}
        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xl shadow-pink-500/5 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Origen de Ventas (Campaña)</h3>
          
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-slate-600">Consultoras Nuevas</span>
                <span className="text-fuchsia-600">{currentCampaign.new_clients_pct}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-fuchsia-600 h-2 rounded-full" style={{ width: `${currentCampaign.new_clients_pct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-slate-600">Reactivaciones</span>
                <span className="text-pink-600">{currentCampaign.reactivations_pct}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-pink-500 h-2 rounded-full" style={{ width: `${currentCampaign.reactivations_pct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-slate-600">Resurtidos / Activas</span>
                <span className="text-emerald-600">{currentCampaign.resort_pct}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${currentCampaign.resort_pct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid de Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi, idx) => (
          <Link
            key={idx}
            href={kpi.href}
            className={`group block bg-white p-6 rounded-3xl border ${kpi.color} shadow-xl shadow-pink-500/5 hover:shadow-fuchsia-500/15 hover:-translate-y-1 transition-all duration-300 relative cursor-pointer`}
          >
            <div className="flex justify-between items-center">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{kpi.title}</p>
              <span className="text-[10px] font-bold text-fuchsia-600 opacity-0 group-hover:opacity-100 transition-opacity">
                Ver detalle ➔
              </span>
            </div>
            <p className={`text-3xl font-black text-slate-900 mt-2 transition-all duration-300 ${!showValues ? 'filter blur-md select-none text-slate-300' : ''}`}>
              {loading ? '...' : kpi.val}
            </p>
            <span className="inline-block text-[11px] font-bold text-fuchsia-600 bg-pink-50 px-3 py-1 rounded-full mt-3">
              {kpi.tag}
            </span>
          </Link>
        ))}
      </div>

      {/* Tablas con Datos Reales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-pink-100 shadow-xl shadow-pink-500/5 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-pink-50/40 to-transparent">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Últimas Transacciones</h3>
              <p className="text-xs text-slate-400">Movimientos en vivo de tu red de ventas</p>
            </div>
            <Link href="/dashboard/pos" className="text-xs font-bold text-fuchsia-600 hover:underline">
              Ver reporte →
            </Link>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400 font-medium">
                Cargando datos del servidor...
              </div>
            ) : transactions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 font-medium">
                No hay transacciones registradas todavía.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-400 uppercase font-bold tracking-wider">
                  <tr>
                    <th className="p-4 pl-6">Vendedora</th>
                    <th className="p-4">Coordinadora</th>
                    <th className="p-4">Modalidad</th>
                    <th className="p-4">Monto</th>
                    <th className="p-4">Estatus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {transactions.slice(0, 5).map((row) => (
                    <tr key={row.id} className="hover:bg-pink-50/30 transition">
                      <td className="p-4 pl-6">
                        <p className="font-bold text-slate-900">{row.seller_name || 'Vendedora'}</p>
                        <p className="text-[10px] text-slate-400 font-normal">Cliente: {row.customer_name || 'General'}</p>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-xl bg-fuchsia-50 font-semibold text-fuchsia-700 border border-fuchsia-200/50">
                          {row.coordinator_name || 'Venta Directa'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-xl bg-slate-100 font-semibold text-slate-600">
                          {row.sale_type || 'Contado'}
                        </span>
                      </td>
                      <td className={`p-4 font-black text-slate-900 text-sm transition-all duration-300 ${!showValues ? 'filter blur-sm select-none text-slate-300' : ''}`}>
                        ${Number(row.total_amount).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold ${getStatusBadge(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Top Vendedoras dinámico */}
        <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xl shadow-pink-500/5 space-y-5">
          <h3 className="font-bold text-slate-900 text-lg border-b border-slate-100 pb-3">Líderes de Ventas</h3>
          <div className="space-y-4">
            {loading ? (
              <p className="text-xs text-slate-400 text-center py-4">Cargando líderes...</p>
            ) : !summary?.top_sellers || summary.top_sellers.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">Sin datos de ventas este mes.</p>
            ) : (
              summary.top_sellers.map((v, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-2xl hover:bg-pink-50/50 transition">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-pink-500 text-white font-black flex items-center justify-center text-xs">
                      #{i + 1}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-xs">{v.name}</p>
                      <p className="text-[10px] text-slate-400 font-medium">Coord: {v.team}</p>
                    </div>
                  </div>
                  <span className={`font-black text-fuchsia-600 text-sm transition-all duration-300 ${!showValues ? 'filter blur-md select-none text-slate-300' : ''}`}>
                    {v.sales}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Mapa de Tlaxcala abajo del todo, a todo el ancho */}
      <DashboardZonesSection showValues={showValues} />
    </div>
  );
}
