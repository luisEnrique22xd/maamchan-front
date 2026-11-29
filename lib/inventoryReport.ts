import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface CampaignReportRow {
  clave: string;
  descripcion: string;
  existencia: number;
  apartados: number;
  disponibles: number;
  valor_catalogo: number;
  valor_vendedora_30: number;
}

export function getCampaignEndDate(startDateStr: string): string {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1);
  const end = new Date(start);
  end.setDate(start.getDate() + 20); // Ventana de 21 días (día inicial + 20 días)
  const yyyy = end.getFullYear();
  const mm = String(end.getMonth() + 1).padStart(2, '0');
  const dd = String(end.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function downloadCampaignReportCSV(params: {
  rows: CampaignReportRow[];
  inventoryType: 'INTERNO' | 'CEDIS';
  startDate: string;
}) {
  const { rows, inventoryType, startDate } = params;
  const endDate = getCampaignEndDate(startDate);

  const escapeCSV = (val: string | number) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines: string[] = [
    escapeCSV(`REPORTE DE INVENTARIO POR CAMPANA (21 DIAS) - ${inventoryType}`),
    escapeCSV(`Periodo: ${startDate} al ${endDate}`),
    '',
    [
      'clave',
      'descripcion',
      'existencia',
      'apartados',
      'disponibles',
      'valor catalogo',
      'valor vendedora (30%)',
    ]
      .map(escapeCSV)
      .join(','),
  ];

  for (const r of rows) {
    lines.push(
      [
        r.clave,
        r.descripcion,
        r.existencia,
        r.apartados,
        r.disponibles,
        r.valor_catalogo.toFixed(2),
        r.valor_vendedora_30.toFixed(2),
      ]
        .map(escapeCSV)
        .join(',')
    );
  }

  const totalExistencia = rows.reduce((acc, r) => acc + r.existencia, 0);
  const totalApartados = rows.reduce((acc, r) => acc + r.apartados, 0);
  const totalDisponibles = rows.reduce((acc, r) => acc + r.disponibles, 0);

  lines.push('');
  lines.push(
    [
      'TOTALES',
      `${rows.length} productos`,
      totalExistencia,
      totalApartados,
      totalDisponibles,
      '',
      '',
    ]
      .map(escapeCSV)
      .join(',')
  );

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Reporte_Campana_21d_${inventoryType}_${startDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCampaignReportPDF(params: {
  rows: CampaignReportRow[];
  inventoryType: 'INTERNO' | 'CEDIS';
  startDate: string;
}) {
  const { rows, inventoryType, startDate } = params;
  const endDate = getCampaignEndDate(startDate);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'letter',
  });

  doc.setFontSize(14);
  doc.text('MADAME CHANTAL — Reporte de Inventario por Campaña (21 días)', 14, 15);

  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(
    `Almacén: ${inventoryType}   |   Campaña: ${startDate} al ${endDate} (21 días)   |   Productos: ${rows.length}`,
    14,
    22
  );
  doc.setTextColor(0);

  const totalExistencia = rows.reduce((acc, r) => acc + r.existencia, 0);
  const totalApartados = rows.reduce((acc, r) => acc + r.apartados, 0);
  const totalDisponibles = rows.reduce((acc, r) => acc + r.disponibles, 0);

  autoTable(doc, {
    startY: 27,
    head: [
      [
        'Clave',
        'Descripción',
        'Existencia',
        'Apartados',
        'Disponibles',
        'Valor Catálogo',
        'Valor Vendedora (30%)',
      ],
    ],
    body: rows.map((r) => [
      r.clave,
      r.descripcion,
      String(r.existencia),
      String(r.apartados),
      String(r.disponibles),
      `$${r.valor_catalogo.toFixed(2)}`,
      `$${r.valor_vendedora_30.toFixed(2)}`,
    ]),
    foot: [
      [
        'TOTALES',
        `${rows.length} productos`,
        String(totalExistencia),
        String(totalApartados),
        String(totalDisponibles),
        '',
        '',
      ],
    ],
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [192, 38, 211] }, // fuchsia-600
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
  });

  doc.save(`Reporte_Campana_21d_${inventoryType}_${startDate}.pdf`);
}