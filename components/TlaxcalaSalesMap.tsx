'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface ZoneSalesItem {
  zone: string;
  lat: number;
  lng: number;
  total_sales: number;
  total_revenue: number;
}

export interface TlaxcalaSalesMapProps {
  zones: ZoneSalesItem[];
}

export default function TlaxcalaSalesMap({ zones }: TlaxcalaSalesMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [19.35, -98.18],
      zoom: 10,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    if (!zones.length) return;

    const maxRevenue = Math.max(...zones.map((z) => z.total_revenue), 1);

    zones.forEach((z) => {
      const ratio = z.total_revenue / maxRevenue;
      const radius = 12 + ratio * 24;

      const marker = L.circleMarker([z.lat, z.lng], {
        radius,
        color: '#c026d3',
        weight: 2,
        fillColor: ratio >= 0.6 ? '#db2777' : '#e879f9',
        fillOpacity: 0.65,
      });

      marker.bindPopup(`
        <div style="font-size: 12px; line-height: 1.4;">
          <strong>${z.zone}</strong><br/>
          Ventas: <b>$${z.total_revenue.toLocaleString('es-MX', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}</b><br/>
          Tickets: ${z.total_sales}
        </div>
      `);

      marker.addTo(layerGroup);
    });
  }, [zones]);

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-[380px] rounded-2xl overflow-hidden border border-slate-200 z-10"
    />
  );
}