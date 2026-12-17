# Table

Source: Paper file "Charming glow", page "Data", artboards `_Introduction · Table`, `Table`, `_Agent Spec · Table`, `Examples · Table (screen tables)`. Family follows Razorpay Blade Table. Doc chrome: "Weft DSL / Documentation" top bar, "Blade AI" product label.

## Components

| Component | Replaces | Purpose |
|---|---|---|
| Table | new | Grid container: density, selection column, columns, loading |
| TableToolbar, TableToolbarActions | ViewToolbar | Title, selected title, actions |
| TableHeader > TableHeaderRow > TableHeaderCell | TableHeaderCell (extended) | Column labels, sort arrow, spans |
| TableBody > TableRow > TableCell | TableCell (extended) | Rows and cells; cells hold any component |
| TableFooter > TableFooterRow > TableFooterCell | new | Totals, label spans columns |
| TablePagination | new | Range and page buttons |

Cells have no special types: compose Text, Badge, Indicator, Amount, Code, Button or Link. Legacy `kind`, `text`, `content`, `align`, `width`, `height`, `edge`, `divider` and `layout="flex"` stay as deprecated fallbacks so the 19 screens render as before. The screen rows (PayoutRow, JournalEntryRow, ReconciliationRow, DailySalesRow, DayBlock, ReportRow, PayoutLineRow, JournalHeader, JournalGroupRow, JournalLine) stay as pattern examples.

## Props

| Component | Prop | Type | Default |
|---|---|---|---|
| Table | `rowDensity` | `compact` (36) \| `normal` (48) \| `comfortable` (60) \| `legacy` (40, header 32, deprecated) | `normal` |
| Table | `selectionType` | `none` \| `single` \| `multiple` (adds 44px column) | `none` |
| Table | `gridTemplateColumns` | string | `150px 1fr 90px 140px 180px` |
| Table | `headerRows` | number | `1` |
| Table | `width`, `height`, `backgroundColor` | number, number, color | `1150`, `0`, surface intense |
| Table | `isLoading`, `isRefreshing` | boolean | `false` |
| Table | `toolbar`, `pagination`, `children` | slots | sample |
| TableRow | `selected`, `isDisabled`, `attention`, `isStriped` | boolean | `false` |
| TableRow | `state` | `default` \| `highlighted` \| `focus` | `default` |
| TableRow | `selectionType`, `rows`, `hoverActions` | enum, number, slot | `none`, `1` |
| TableCell / TableHeaderCell | `layout` | `flex` (legacy) \| `grid` | `flex` |
| TableCell / TableHeaderCell | `textAlign` | `left` \| `center` \| `right` | `left` |
| TableCell / TableHeaderCell / TableFooterCell | `gridColumnStart/End`, `gridRowStart/End` | number (0 = auto) | `0` |
| TableHeaderCell | `sortDirection` | `none` \| `ascending` \| `descending` | `none` |
| TableToolbar | `title`, `selectedTitle`, `selected`, `placement` | string, string, boolean, `inline` \| `overlay` | `''`, `'2 items selected'`, `false`, `inline` |
| TablePagination | `currentPage`, `pageSize`, `totalItems` | number, 10 \| 25 \| 50, number | `1`, `10`, `120` |

Paper has no context, state or events: Blade's `selectionType`, `isStriped` (Blade `showStripedRows`) and `isGrouped` behaviours are repeated or set on the row. `isHeaderSticky`, `isFooterSticky`, `stickyColumns`, `sortFunctions`, `onSortChange`, `checkboxDisplay`, `multiSelectTrigger`, `showBorderedCells`, `onClick`, `onHover` exist in code only.

## Tokens

| Part | Token |
|---|---|
| Row hover, striped | `--table-row-background-highlighted` |
| Row selected | `--table-row-background-selected` |
| Row attention (app extra) | `--table-row-background-attention` |
| Cell / row border | `--surface-border-gray-muted` |
| Table border | `--surface-border-gray-normal` |
| Header background | `--surface-background-gray-moderate` |
| Header text | `--surface-text-gray-subtle` (Blade: muted) |
| Footer background | `--interactive-background-gray-faded` |
| Group row | `--surface-background-gray-moderate` |
| Toolbar selected | `--interactive-background-primary-faded` |
| Focus ring | `--focus-ring-neutral`, inset 2px |

## Density mapping

The app's rows are 40px (daily sales grid) and 44px (list tables, header 32). Blade densities are 36 / 48 / 60 with a 36 header. The screens keep the deprecated `legacy` density; Compact (36) is the nearest Blade density.

## Spanning

- Column-spanning header cell: Blade pattern (`gridColumnStart` 3, `gridColumnEnd` 6).
- Two-row grouped header (Daily sales, Sales match detail, Payout journal, Journal detail): app pattern, not in Blade's examples. Use `headerRows` 2, `TableHeaderRow rows` 2, cells with `gridRowStart/End`.
- Row-spanning body cell (DayBlock): Blade pattern. Here a `TableRow` with `rows` > 1; hover and selection tint the whole block (Blade tints only the cell's own row).
- Footer total: label `TableFooterCell` with `gridColumnEnd` N, then amount cells.
- Grouped rows: group header row whose first cell spans all columns; subtotal line is an app extra.

## Accessibility

- Roles `table`, `rowgroup`, `row`, `columnheader`, `cell`; spanning cells carry `colspan` / `rowspan`.
- `aria-sort` on sorted headers; row `aria-selected`; select-all uses mixed state.
- Selection is never colour alone: the tint comes with a ticked checkbox.
- Body text `--surface-text-gray-normal` on surface and on the highlighted / selected / attention rows passes 4.5:1. Header text `--surface-text-gray-subtle` (zinc-600) passes on the moderate surface. Disabled rows are dimmed to 50% (exempt, no Blade token).

## Design reasoning

Compact rows for working lists, normal by default, comfortable for two-line rows. Numbers right-aligned in mono, text left. A group is one spanning cell, not a repeated label. Tints follow the pointer; amber is for rows that need a decision.
