/** Datos de ejemplo 100 % anonimizados para el catálogo (sin nombres reales). */
import type { ReactNode } from 'react';
import { formatNumber, type Command, type ComboboxItem, type TableColumn } from '@ds';

export interface RmaRow {
  id: string;
  code: string;
  customer: string;
  reference: string;
  serial: string;
  status: 'P' | 'X' | 'Y' | 'R';
  priority: 1 | 2 | 3 | 4;
  hours: number;
  amount: number;
  location: string;
}

export const RMA_ROWS: RmaRow[] = [
  { id: '1', code: 'RMA-2026-0166', customer: 'Cliente Industrial 014', reference: '6SN1118-0DH21-0AA0', serial: 'T-J17040218', status: 'X', priority: 1, hours: 3.5, amount: 1284.4, location: '2B' },
  { id: '2', code: 'RMA-2026-0171', customer: 'Distribuidor Norte 003', reference: '6SL3120-1TE21-0AA3', serial: 'XAN905-001234', status: 'Y', priority: 2, hours: 6, amount: 2410, location: '1A' },
  { id: '3', code: 'RMA-2026-0158', customer: 'Mantenimiento Sur 021', reference: 'A06B-6079-H106', serial: 'V12345678', status: 'P', priority: 3, hours: 1.25, amount: 386.9, location: '4D' },
  { id: '4', code: 'RMA-2026-0180', customer: 'Cliente Industrial 007', reference: 'EVS9324-ES', serial: '1310123456789', status: 'R', priority: 4, hours: 8.75, amount: 3120.15, location: '3C' },
  { id: '5', code: 'RMA-2026-0149', customer: 'Distribuidor Este 011', reference: '6SE7022-6TC61', serial: 'D-A99001122', status: 'X', priority: 2, hours: 4, amount: 958, location: '2A' },
  { id: '6', code: 'RMA-2026-0175', customer: 'Cliente Final 102', reference: '3RW4027-1BB14', serial: 'SR-77120004', status: 'P', priority: 1, hours: 0.5, amount: 145.5, location: '1C' },
];

export const STATUS_LABEL: Record<RmaRow['status'], string> = { P: 'Pendiente', X: 'Presupuestado', Y: 'Aceptado', R: 'Reparado' };
export const STATUS_TONE = { P: 'neutral', X: 'info', Y: 'success', R: 'success' } as const;
export const PRIORITY_LABEL: Record<RmaRow['priority'], string> = { 1: 'Máquina parada', 2: 'Urgente', 3: 'Normal', 4: 'Reparación directa' };

/** Importe es-ES con millares siempre agrupados (1.284,40 €), igual que formatNumber del DS. */
export const eur = (n: number) => `${formatNumber(n, 2)} €`;

export const COMBO_ITEMS: ComboboxItem[] = [
  { value: '6SN1118-0DH21-0AA0', label: '6SN1118-0DH21-0AA0', description: 'SIMODRIVE 611 · tarjeta de regulación' },
  { value: '6SL3120-1TE21-0AA3', label: '6SL3120-1TE21-0AA3', description: 'SINAMICS S120 · módulo motor' },
  { value: '6SE7022-6TC61', label: '6SE7022-6TC61', description: 'MASTERDRIVES · convertidor' },
  { value: 'A06B-6079-H106', label: 'A06B-6079-H106', description: 'FANUC · amplificador servo' },
  { value: 'EVS9324-ES', label: 'EVS9324-ES', description: 'LENZE · servoconvertidor' },
  { value: '3RW4027-1BB14', label: '3RW4027-1BB14', description: 'SIRIUS · arrancador suave' },
  { value: '6ES7138-4CA01-0AA0', label: '6ES7138-4CA01-0AA0', description: 'ET200S · módulo de potencia' },
];

export const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export function makeCommands(log: (msg: string) => void): Command[] {
  return [
    { id: 'go-queues', group: 'Navegación', label: 'Ir a Colas vivas', icon: 'inbox', shortcut: ['G', 'C'], onSelect: () => log('Colas vivas') },
    { id: 'go-wms', group: 'Navegación', label: 'Ir a Inventario WMS', icon: 'warehouse', shortcut: ['G', 'W'], onSelect: () => log('Inventario WMS') },
    { id: 'go-pricing', group: 'Navegación', label: 'Abrir Pricing AI', icon: 'calculator', keywords: ['precio', 'margen'], onSelect: () => log('Pricing AI') },
    { id: 'rma-new', group: 'Expediente', label: 'Nuevo expediente RMA', icon: 'plus', shortcut: ['Ctrl', 'N'], onSelect: () => log('Nuevo RMA') },
    { id: 'rma-quote', group: 'Expediente', label: 'Emitir presupuesto', icon: 'file-text', keywords: ['oferta', 'X'], onSelect: () => log('Emitir presupuesto') },
    { id: 'rma-ship', group: 'Expediente', label: 'Generar albarán de transporte', icon: 'truck', onSelect: () => log('Albarán') },
    { id: 'rma-d5', group: 'Expediente', label: 'Generar informe D5', icon: 'file-pdf', disabled: true, description: 'Requiere test de taller OK', onSelect: () => log('D5') },
    { id: 'find-0166', group: 'Buscar', label: 'RMA-2026-0166 · Cliente Industrial 014', icon: 'hash', keywords: ['6SN1118'], onSelect: () => log('RMA-2026-0166') },
    { id: 'theme', group: 'Preferencias', label: 'Cambiar tema claro / oscuro', icon: 'moon', onSelect: () => log('Tema') },
  ];
}

export function rmaColumns(render: {
  status: (r: RmaRow) => ReactNode;
  priority: (r: RmaRow) => ReactNode;
}): TableColumn<RmaRow>[] {
  return [
    { key: 'code', header: 'Expediente', mono: true, render: (r) => <span className="co-ks-nowrap">{r.code}</span> },
    { key: 'customer', header: 'Cliente' },
    { key: 'reference', header: 'Referencia', mono: true },
    { key: 'status', header: 'Estado', render: render.status, sortValue: (r) => r.status },
    { key: 'priority', header: 'Prioridad', render: render.priority },
    { key: 'hours', header: 'Horas', align: 'right', render: (r) => r.hours.toLocaleString('es-ES', { minimumFractionDigits: 2 }) },
    { key: 'amount', header: 'Importe', align: 'right', mono: true, render: (r) => eur(r.amount) },
    { key: 'location', header: 'Ubic.', mono: true, sortable: false },
  ];
}
