import { ListBulletsIcon, PuzzlePieceIcon } from '@phosphor-icons/react';
import { Badge } from '@ds';
import { Section } from '../ui/Section';

const EXISTING = [
  'TopBar', 'Card', 'Tabs', 'Table', 'Dialog', 'Stat', 'Badge', 'Tag', 'Alert', 'Stepper', 'Input', 'Select', 'Checkbox',
  'Radio', 'Switch', 'Button', 'IconButton', 'Icon', 'Tooltip', 'SectionHead', 'ChartFrame', 'BarChart', 'LineChart', 'Sparkline', 'Logo',
] as const;

const NEW = [
  'Drawer', 'DropdownMenu', 'ContextMenu', 'Popover', 'Combobox', 'CommandPalette', 'DataToolbar', 'FilterChip', 'KeyValueList', 'Toast',
  'SegmentedControl', 'EmptyState', 'Skeleton', 'ProgressBar', 'Timeline',
] as const;

const FLOATING = new Set(['Dialog', 'Drawer', 'Popover', 'DropdownMenu', 'ContextMenu', 'Select', 'Combobox', 'Tooltip', 'CommandPalette', 'Toast']);

export const CONTRACT_SECTIONS = [
  { id: 'existentes', label: 'Existentes (25)' },
  { id: 'nuevos', label: 'Nuevos ERP v2 (15)' },
] as const;

function ComponentTable({ names, api }: { names: readonly string[]; api: string }) {
  return (
    <table className="co-ks-table co-ks-table--compact">
      <thead>
        <tr>
          <th scope="col">Componente</th>
          <th scope="col">API</th>
          <th scope="col">Portal</th>
          <th scope="col">Estado</th>
        </tr>
      </thead>
      <tbody>
        {names.map((n) => (
          <tr key={n}>
            <td data-label="Componente">
              <code>{n}</code>
            </td>
            <td data-label="API" className="co-ks-meta">
              {api}
            </td>
            <td data-label="Portal" className="co-ks-meta">
              {FLOATING.has(n) ? 'document.body · --co-z-*' : '—'}
            </td>
            <td data-label="Estado">
              <Badge tone="success">Implementado</Badge>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ContractPage() {
  return (
    <>
      <header className="co-ks-pagehead">
        <h1 className="co-ks-pagehead__title">Contrato @ds</h1>
        <p className="co-ks-pagehead__text">
          Inventario de la API pública que fija CLAUDE.md §3. Los 40 componentes están implementados sobre @base-ui/react y
          @phosphor-icons/react; las firmas v1 las verifica tests/ds-contract.test.ts contra la instantánea del ERP.
        </p>
      </header>
      <div className="co-ks-stack">
        <Section id="existentes" title="Existentes · drop-in, misma API que v1" icon={<ListBulletsIcon size={15} />}>
          <ComponentTable names={EXISTING} api="Firma v1 sin cambios" />
        </Section>
        <Section id="nuevos" title="Nuevos ERP v2" icon={<PuzzlePieceIcon size={15} />}>
          <ComponentTable names={NEW} api="Nueva" />
        </Section>
      </div>
    </>
  );
}
