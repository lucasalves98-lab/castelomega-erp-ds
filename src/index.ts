/**
 * @ds · API pública de CastelOmega DS v2.
 *
 * Los estilos se cargan aparte con `import '@ds/styles/index.css'` (tokens,
 * puente legacy, base y componentes) para que el anfitrión decida cuándo.
 *
 * 25 componentes drop-in con la firma v1 (CLAUDE.md §3.1) + los helpers que
 * el ERP también importa (`RadioGroup`, `StatGrid`, `Field`, `Legend`,
 * `formatNumber`, `seriesColor`, `LOGO_SOURCES`) + 15 componentes nuevos ERP v2
 * (CLAUDE.md §3.2). El contrato lo fija tests/ds-contract.test.ts.
 */
export * from './tokens/color';
export * from './tokens/data-viz';
export * from './tokens/legacy-map';

/* ---- 25 existentes (drop-in v1) ---- */
export { TopBar } from './components/TopBar/TopBar';
export type { TopBarNavItem, TopBarProps } from './components/TopBar/TopBar';
export { Card } from './components/Card/Card';
export type { CardProps } from './components/Card/Card';
export { Tabs } from './components/Tabs/Tabs';
export type { TabItem, TabsProps } from './components/Tabs/Tabs';
export { Table } from './components/Table/Table';
export type { SortDirection, TableColumn, TableProps, TableSort } from './components/Table/Table';
export { Dialog } from './components/Dialog/Dialog';
export type { DialogProps } from './components/Dialog/Dialog';
export { Stat, StatGrid } from './components/Stat/Stat';
export type { StatDelta, StatProps } from './components/Stat/Stat';
export { Badge } from './components/Badge/Badge';
export type { BadgeProps, StatusTone, Tone } from './components/Badge/Badge';
export { Tag } from './components/Tag/Tag';
export type { TagProps } from './components/Tag/Tag';
export { Alert } from './components/Alert/Alert';
export type { AlertProps } from './components/Alert/Alert';
export { Stepper } from './components/Stepper/Stepper';
export type { StepperProps, StepperStep } from './components/Stepper/Stepper';
export { Input } from './components/Input/Input';
export type { InputProps } from './components/Input/Input';
export { Field } from './components/Field/Field';
export type { FieldProps } from './components/Field/Field';
export { Select } from './components/Select/Select';
export type { SelectOption, SelectProps } from './components/Select/Select';
export { Checkbox } from './components/Checkbox/Checkbox';
export type { CheckboxProps } from './components/Checkbox/Checkbox';
export { Radio, RadioGroup } from './components/Radio/Radio';
export type { RadioGroupOption, RadioGroupProps, RadioProps } from './components/Radio/Radio';
export { Switch } from './components/Switch/Switch';
export type { SwitchProps } from './components/Switch/Switch';
export { Button, Spinner } from './components/Button/Button';
export type { ButtonProps, ButtonVariant } from './components/Button/Button';
export { IconButton } from './components/IconButton/IconButton';
export type { IconButtonProps } from './components/IconButton/IconButton';
export { Icon } from './components/Icon/Icon';
export type { IconName, IconProps, IconSize, IconWeightName } from './components/Icon/Icon';
export { ICON_NAMES, V1_ICONS, V2_ICONS } from './components/Icon/registry';
export { Tooltip, TooltipProvider } from './components/Tooltip/Tooltip';
export type { TooltipProps, TooltipProviderProps } from './components/Tooltip/Tooltip';
export { SectionHead } from './components/SectionHead/SectionHead';
export type { SectionHeadProps } from './components/SectionHead/SectionHead';
export { BarChart, ChartFrame, Legend, LineChart, Sparkline, formatNumber, seriesColor } from './components/Chart/Chart';
export type { BarChartProps, ChartFrameProps, ChartSeries, LegendItem, LineChartProps, SparklineProps } from './components/Chart/Chart';
export { Logo, LOGO_SOURCES } from './components/Logo/Logo';
export type { LogoProps, LogoTone, LogoVariant } from './components/Logo/Logo';

/* ---- 15 nuevos ERP v2 ---- */
export { Drawer } from './components/Drawer/Drawer';
export type { DrawerProps } from './components/Drawer/Drawer';
export { DropdownMenu } from './components/DropdownMenu/DropdownMenu';
export type { DropdownMenuProps, MenuActionItem, MenuCheckboxEntry, MenuEntry, MenuGroupEntry, MenuSeparatorEntry } from './components/DropdownMenu/DropdownMenu';
export { ContextMenu } from './components/ContextMenu/ContextMenu';
export type { ContextMenuProps } from './components/ContextMenu/ContextMenu';
export { Popover } from './components/Popover/Popover';
export type { PopoverProps } from './components/Popover/Popover';
export { Combobox } from './components/Combobox/Combobox';
export type { ComboboxItem, ComboboxProps } from './components/Combobox/Combobox';
export { CommandPalette, filterCommands } from './components/CommandPalette/CommandPalette';
export type { Command, CommandPaletteProps } from './components/CommandPalette/CommandPalette';
export { DataToolbar } from './components/DataToolbar/DataToolbar';
export type { DataToolbarProps, DataToolbarSearch } from './components/DataToolbar/DataToolbar';
export { FilterChip } from './components/FilterChip/FilterChip';
export type { FilterChipProps } from './components/FilterChip/FilterChip';
export { KeyValueList } from './components/KeyValueList/KeyValueList';
export type { KeyValueItem, KeyValueListProps } from './components/KeyValueList/KeyValueList';
export { Toast, ToastProvider, useToast } from './components/Toast/Toast';
export type { ToastApi, ToastOptions, ToastProviderProps, ToastTone } from './components/Toast/Toast';
export { SegmentedControl } from './components/SegmentedControl/SegmentedControl';
export type { SegmentedControlProps, SegmentedOption } from './components/SegmentedControl/SegmentedControl';
export { EmptyState } from './components/EmptyState/EmptyState';
export type { EmptyStateProps } from './components/EmptyState/EmptyState';
export { Skeleton } from './components/Skeleton/Skeleton';
export type { SkeletonProps } from './components/Skeleton/Skeleton';
export { ProgressBar } from './components/ProgressBar/ProgressBar';
export type { ProgressBarProps } from './components/ProgressBar/ProgressBar';
export { Timeline } from './components/Timeline/Timeline';
export type { TimelineItem, TimelineProps } from './components/Timeline/Timeline';

/* ---- Infraestructura de capas (pila de Escape) ---- */
export { isTopLayer, layerStack } from './components/_shared/layers';
