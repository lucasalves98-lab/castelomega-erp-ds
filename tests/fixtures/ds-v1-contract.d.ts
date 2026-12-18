import type * as React from 'react';

/* CastelOmega design system — runtime global: window.CastelOmegaDS (React 18 on the page). */

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';
export type StatusTone = 'info' | 'success' | 'warning' | 'danger';
export type Size = 'sm' | 'md' | 'lg';

export interface IconProps extends React.SVGAttributes<SVGSVGElement> {
  /** Lucide name from the curated set (Icon.names), e.g. 'wrench', 'cpu', 'truck'. */
  name: string;
  /** sm 16 · md 20 · lg 24 · xl 32; null inherits 1.25em. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | null;
  /** Accessible name when the icon carries meaning alone. */
  label?: string;
}
export declare function Icon(props: IconProps): React.ReactElement | null;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = rojo, one per view · secondary = outline · ghost · danger (destructive). */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  /** sm 32 · md 40 · lg 56 (web CTA). */
  size?: Size;
  block?: boolean;
  icon?: string;
  trailingIcon?: string;
  loading?: boolean;
  href?: string;
}
export declare const Button: React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>>;

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  /** Required accessible name. */
  label: string;
  variant?: 'secondary' | 'ghost' | 'primary';
  size?: Size;
  round?: boolean;
  tooltip?: boolean;
}
export declare const IconButton: React.ForwardRefExoticComponent<IconButtonProps & React.RefAttributes<HTMLButtonElement>>;

export interface FieldProps {
  id: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  className?: string;
  children?: React.ReactNode;
}
export declare function Field(props: FieldProps): React.ReactElement;

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  icon?: string;
  /** Unit or short text after the value (e.g. 'kW', 'h', '€'). */
  suffix?: React.ReactNode;
  size?: Size;
  multiline?: boolean;
  /** Monospace for serials, references and case numbers. */
  mono?: boolean;
  fieldClassName?: string;
}
export declare const Input: React.ForwardRefExoticComponent<InputProps & React.RefAttributes<HTMLInputElement>>;

export interface SelectOption { value: string; label: React.ReactNode; disabled?: boolean }
export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  options?: Array<string | SelectOption>;
  placeholder?: string;
  size?: Size;
  fieldClassName?: string;
}
export declare const Select: React.ForwardRefExoticComponent<SelectProps & React.RefAttributes<HTMLSelectElement>>;

export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  indeterminate?: boolean;
}
export declare const Checkbox: React.ForwardRefExoticComponent<CheckboxProps & React.RefAttributes<HTMLInputElement>>;

export interface RadioProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
}
export declare const Radio: React.ForwardRefExoticComponent<RadioProps & React.RefAttributes<HTMLInputElement>>;
export interface RadioGroupProps {
  legend?: React.ReactNode;
  name: string;
  options: Array<{ value: string; label: React.ReactNode; hint?: React.ReactNode; disabled?: boolean }>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  inline?: boolean;
  className?: string;
}
export declare function RadioGroup(props: RadioGroupProps): React.ReactElement;

export interface SwitchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
}
export declare const Switch: React.ForwardRefExoticComponent<SwitchProps & React.RefAttributes<HTMLInputElement>>;

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  /** Icon name; status tones default to their own icon; false hides it. */
  icon?: string | false;
  dot?: boolean;
  count?: number;
}
export declare function Badge(props: BadgeProps): React.ReactElement;

export interface TagProps extends React.HTMLAttributes<HTMLElement> {
  icon?: string;
  selected?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  onRemove?: (e: React.MouseEvent) => void;
  removeLabel?: string;
}
export declare function Tag(props: TagProps): React.ReactElement;

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: StatusTone;
  title?: React.ReactNode;
  actions?: React.ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}
export declare function Alert(props: AlertProps): React.ReactElement;

export interface TooltipProps {
  content: React.ReactNode;
  placement?: 'top' | 'bottom';
  id?: string;
  className?: string;
  /** One focusable element. */
  children: React.ReactElement;
}
export declare function Tooltip(props: TooltipProps): React.ReactElement;

export interface TabItem { value: string; label: React.ReactNode; count?: number; disabled?: boolean; content?: React.ReactNode }
export interface TabsProps {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** underline (red 2px indicator) · segmented (square segmented control). */
  variant?: 'underline' | 'segmented';
  label?: string;
  id?: string;
  className?: string;
}
export declare function Tabs(props: TabsProps): React.ReactElement;

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: 'default' | 'raised' | 'outline';
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  titleAs?: keyof JSX.IntrinsicElements;
  /** Icon name: pins a red IconTile to the top-left corner. */
  icon?: string;
  media?: React.ReactNode;
  footer?: React.ReactNode;
  href?: string;
}
export declare function Card(props: CardProps): React.ReactElement;

export interface IconTileProps extends React.HTMLAttributes<HTMLSpanElement> {
  icon?: string;
  /** Short mark instead of an icon, e.g. '24H'. */
  text?: string;
  shape?: 'square' | 'disc';
  /** sm 40 · md 64 · lg 80. */
  size?: Size;
  glow?: boolean;
  label?: string;
}
export declare function IconTile(props: IconTileProps): React.ReactElement;

export interface StatProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode;
  value: React.ReactNode;
  unit?: React.ReactNode;
  delta?: { value: React.ReactNode; direction: 'up' | 'down'; good: boolean };
  /** The base the number was measured on, e.g. 'Últimos 30 días · 412 expedientes'. */
  note?: React.ReactNode;
  progress?: number;
}
export declare function Stat(props: StatProps): React.ReactElement;
export declare function StatGrid(props: React.HTMLAttributes<HTMLDivElement>): React.ReactElement;

export interface TableColumn<Row = any> {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
  mono?: boolean;
  sortable?: boolean;
  render?: (row: Row) => React.ReactNode;
}
export interface TableProps<Row = any> {
  columns: TableColumn<Row>[];
  rows: Row[];
  rowKey?: string;
  caption?: string;
  dense?: boolean;
  onRowClick?: (row: Row) => void;
  selectedKey?: string | number;
  empty?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}
export declare function Table<Row = any>(props: TableProps<Row>): React.ReactElement;

export interface TopBarNavItem { label: string; href?: string; active?: boolean; menu?: boolean; onClick?: () => void }
export interface TopBarProps extends React.HTMLAttributes<HTMLElement> {
  logo?: React.ReactNode;
  /** App name after the logo, e.g. 'Gestión RMA'. */
  product?: React.ReactNode;
  nav?: TopBarNavItem[];
  actions?: React.ReactNode;
}
export declare function TopBar(props: TopBarProps): React.ReactElement;

export interface AccordionProps {
  items: Array<{ value: string; title: React.ReactNode; content: React.ReactNode }>;
  defaultValue?: string | string[];
  multiple?: boolean;
  id?: string;
  className?: string;
}
export declare function Accordion(props: AccordionProps): React.ReactElement;

export interface EyebrowProps extends React.HTMLAttributes<HTMLElement> {
  as?: keyof JSX.IntrinsicElements;
  size?: 'sm' | 'md';
}
export declare function Eyebrow(props: EyebrowProps): React.ReactElement;
export interface SectionHeadProps extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  actions?: React.ReactNode;
  /** page (apps, heading-2) · section (heading-1) · hero (display-xl). */
  level?: 'page' | 'section' | 'hero';
  as?: keyof JSX.IntrinsicElements;
}
export declare function SectionHead(props: SectionHeadProps): React.ReactElement;

export interface LogoProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  variant?: 'horizontal' | 'stacked' | 'isotipo';
  /** white on black/dark grounds · ink on paper/light grounds. Ignored for isotipo. */
  tone?: 'white' | 'ink';
  height?: number;
  /** Override the file URL (required outside this system's origin). */
  src?: string;
}
export declare function Logo(props: LogoProps): React.ReactElement;
export declare const LOGO_SOURCES: Record<'horizontal-white' | 'horizontal-ink' | 'stacked-white' | 'stacked-ink' | 'isotipo', string>;

export interface DialogProps {
  open: boolean;
  onClose?: () => void;
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Render in flow without the backdrop (docs/previews). */
  inline?: boolean;
  closeLabel?: string;
  id?: string;
  className?: string;
  children?: React.ReactNode;
}
export declare function Dialog(props: DialogProps): React.ReactElement | null;

export interface StepperProps {
  steps: Array<{ label: string; meta?: React.ReactNode }>;
  /** Index of the active step. */
  current?: number;
  /** State of the active step. */
  status?: 'active' | 'blocked' | 'error';
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  className?: string;
}
export declare function Stepper(props: StepperProps): React.ReactElement;

/* ---------- Marca: patrones ---------- */
export interface HeadlineProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** Context line, Chakra Petch Light. */
  light?: React.ReactNode;
  /** Outcome line, Chakra Petch Bold. */
  bold?: React.ReactNode;
  /** hero 70 · section 45 · page 28. */
  size?: 'hero' | 'section' | 'page';
  as?: keyof JSX.IntrinsicElements;
  /** Paint the bold line in brand-text (once per view, 24px+ only). */
  accent?: boolean;
}
export declare function Headline(props: HeadlineProps): React.ReactElement;
export interface GhostTextProps extends React.HTMLAttributes<HTMLDivElement> {
  text?: string;
  /** Font size in px or a CSS length. Default 280. */
  size?: number | string;
  align?: 'bottom' | 'center' | 'top';
  /** Spread the letters across the full width, as on the web. */
  spread?: boolean;
}
export declare function GhostText(props: GhostTextProps): React.ReactElement;
export interface NumeralProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Number (padded to two digits) or text. */
  n: number | string;
  /** sm 32 · md 56 · lg 96. */
  size?: 'sm' | 'md' | 'lg';
}
export declare function Numeral(props: NumeralProps): React.ReactElement;
export interface HairGridProps extends React.HTMLAttributes<HTMLDivElement> {
  columns?: number;
  /** Y positions (px or CSS length) that get red nodes at every column line. */
  rows?: Array<number | string>;
  /** Also draw those rows as horizontal hairlines. */
  rules?: boolean;
  /** Side inset of the frame (px or CSS length). */
  inset?: number | string;
}
export declare function HairGrid(props: HairGridProps): React.ReactElement;
export interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  as?: keyof JSX.IntrinsicElements;
  /** ms before the entrance starts. */
  delay?: number;
  /** Reveal each direct child 70ms after the previous one. */
  stagger?: boolean;
}
export declare function Reveal(props: RevealProps): React.ReactElement;

/* ---------- Datos: gráficos ---------- */
export interface ChartSeries { name: string; values: number[] }
export interface LegendItem { name: string; /** CSS colour; default: the fixed data-n order. */ color?: string }
export declare function Legend(props: { items: LegendItem[]; className?: string }): React.ReactElement;
export interface ChartFrameProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  legend?: LegendItem[] | null;
  /** Source and base, e.g. 'Fuente: Velneo · 412 expedientes · últimos 90 días'. */
  note?: React.ReactNode;
  /** Table view behind the Gráfico/Tabla switch (rows need a unique _k). */
  table?: { columns: TableColumn[]; rows: any[]; rowKey?: string };
  actions?: React.ReactNode;
}
export declare function ChartFrame(props: ChartFrameProps): React.ReactElement;
export interface BarChartProps extends Omit<ChartFrameProps, 'legend' | 'table'> {
  /** One series. */
  data?: Array<{ label: string; value: number }>;
  /** Grouped: category labels + up to 5 series. */
  categories?: string[];
  series?: ChartSeries[];
  orientation?: 'vertical' | 'horizontal';
  /** Label kept in data-1; the rest turn data-muted (single series). */
  highlight?: string;
  unit?: string;
  decimals?: number;
  /** Plot height in px (vertical). Default 240. */
  height?: number;
  labels?: 'highlight' | 'all' | 'none';
  /** Category label column in px (horizontal). Default 150. */
  labelWidth?: number;
}
export declare function BarChart(props: BarChartProps): React.ReactElement;
export interface LineChartProps extends Omit<ChartFrameProps, 'legend' | 'table'> {
  labels: string[];
  series: ChartSeries[];
  /** Dashed reference line. */
  target?: { value: number; label?: string };
  unit?: string;
  decimals?: number;
  height?: number;
  /** Y axis start; default 0. */
  yMin?: number;
  /** Name each line at its end (2–4 series). Default true. */
  endLabels?: boolean;
}
export declare function LineChart(props: LineChartProps): React.ReactElement;
export interface SparklineProps extends React.SVGAttributes<SVGSVGElement> {
  values: number[];
  width?: number;
  height?: number;
  label?: string;
}
export declare function Sparkline(props: SparklineProps): React.ReactElement | null;
/** es-ES number: 1.284 · 7,4 · −3. */
export declare function formatNumber(value: number, decimals?: number): string;
/** var(--data-1)…var(--data-5); index 5+ → var(--data-muted). */
export declare function seriesColor(index: number): string;

declare global {
  interface Window {
    CastelOmegaDS: {
      Icon: typeof Icon; Button: typeof Button; IconButton: typeof IconButton; Field: typeof Field; Input: typeof Input; Select: typeof Select;
      Checkbox: typeof Checkbox; Radio: typeof Radio; RadioGroup: typeof RadioGroup; Switch: typeof Switch; Badge: typeof Badge; Tag: typeof Tag;
      Alert: typeof Alert; Tooltip: typeof Tooltip; Tabs: typeof Tabs; Card: typeof Card; IconTile: typeof IconTile; Stat: typeof Stat; StatGrid: typeof StatGrid;
      Table: typeof Table; TopBar: typeof TopBar; Accordion: typeof Accordion; Eyebrow: typeof Eyebrow; SectionHead: typeof SectionHead;
      Logo: typeof Logo; LOGO_SOURCES: typeof LOGO_SOURCES; Dialog: typeof Dialog; Stepper: typeof Stepper;
      Headline: typeof Headline; GhostText: typeof GhostText; Numeral: typeof Numeral; HairGrid: typeof HairGrid; Reveal: typeof Reveal;
      ChartFrame: typeof ChartFrame; Legend: typeof Legend; BarChart: typeof BarChart; LineChart: typeof LineChart; Sparkline: typeof Sparkline;
      formatNumber: typeof formatNumber; seriesColor: typeof seriesColor;
    };
  }
}
