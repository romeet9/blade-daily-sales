# Blade components — index

Paper file `01M9AM4V055974VC708JR2B7MG`. Doc column: ✅ written, — not yet (read the Paper component code and its state sheet instead).
Code column: where the app implements it today — React export, CSS class, or inline in a page.

## Basics
| Component | Paper id | What it is | Code today | Doc |
|---|---|---|---|---|
| Icon | Cb1 | Remix icon set used by the app | `Icon` (app/icons.tsx) | — |
| Button | Cb2 | Pill button: primary / secondary / tertiary, sm / md | `.btn` | — |
| IconButton | Cb3 | 28px icon-only button: ghost / round | `.icon-btn`, `.round-btn` | — |
| SearchField | Cb4 | Search input with shortcut, validation | `.search` | — |
| ViewTab | Cb5 | View filter pill in toolbars (All / Not built / processor) | `.vtab` | — |
| Chip | Cb6 | Status badge: not built / draft / posted / reconciled | `.chip` | — |
| Status | CbE | Icon + label indicator (ok, warn, wait, partial, ready, todo) | `.po-st`, `StatusCell` | — |
| Checkbox | Cb1B | Unchecked / checked / indeterminate | `.lm-cb` | — |
| Link | Cb1C | Inline / underlined link | `.jd-link`, `.jd-card-link` | — |
| ProcessorLogo | CbD | Shopify / PayPal / Amazon / Stripe marks | `Proc`, `PLogo` (app/logos.tsx) | — |
| Avatar | Cb1F | User / Ronin / bank | `.sb-avatar`, `.act-av` | — |
| Divider | Cb1G | Horizontal / vertical rule | — | — |
| Spinner | Cb1L | Dot loader | — | — |
| ProgressRing | Cb1E | Match progress ring: progress / done / alert / empty | `Ring` (app/BankCalendar.tsx) | — |
| SegmentedControl | Cb10 | Two-option switch | inline | — |

## Navigation & shell
| Component | Paper id | What it is | Code today | Doc |
|---|---|---|---|---|
| AppShell | CbC | Whole window: sidebar, tab strip, main panel | app/page.tsx | — |
| Sidebar | CbA | Side nav with sections | `SideNav` (app/SideNav.tsx) | — |
| NavItem | Cb7 | Side nav row: top / nested / tree | `.sn-item`, `.nav-item` | — |
| NavGroupTitle | Cb8 | Side nav group heading | `.sn-grp-title` | — |
| Topbar | CbB | Breadcrumbs + actions bar | `Topbar` (app/chrome.tsx) | — |
| Breadcrumb | Cb9 | One crumb with icon | `.crumb` | — |
| WindowTab | Cb1D | Browser-style window tab | `.wtab` (app/page.tsx) | — |
| ViewToolbar | CbH | Row of view tabs + actions above a table | `.toolbar` | — |

## Data
| Component | Paper id | What it is | Code today | Doc |
|---|---|---|---|---|
| TableCell | CbF | Table cell: text / strong / mono / amount / muted / faint | `.td` | — |
| TableHeaderCell | CbG | Table header cell | `.th` | — |
| PanelCard | CbI | Collapsible side-panel card | `.jd-card` (app/cards.tsx) | — |
| PropertyRow | CbJ | Label / value row in a card | `.po-prop` | — |
| FlowRow | CbK | Amount line in "From sales to bank" | `.pd-flow-row` | — |
| StepItem | CbL | Step in the Steps timeline | `.pd-step` | — |
| ExceptionRow | CbM | Exception line in the Exceptions card | `ExceptionsCard` (app/cards.tsx) | — |
| ActivityRow | CbN | Event line in the Activity card | `ActivityCard` (app/cards.tsx) | — |
| EmptyState | Cb18 | Placeholder for screens not built yet | app/page.tsx | — |

## Overlays
| Component | Paper id | What it is | Code today | Doc |
|---|---|---|---|---|
| Tooltip | Cb1H | Hover hint with shortcut | `InfoTip`, `Tip`, `.icon-btn::after` | — |
| Menu | Cb1J | Dropdown list with search and sections | `AddFilterMenu` (app/filters.tsx), `.lm-*` | — |
| MenuItem | Cb1I | One menu row | `.lm-item` | — |
| Popover | Cb1K | Hover card | `.bc-card` (app/BankCalendar.tsx) | — |

## Patterns (screen-specific)
| Component | Paper id | Used on | Code today | Doc |
|---|---|---|---|---|
| PayoutRow | CbO | All payouts | inline (app/AllPayouts.tsx) | — |
| PayoutLineRow | CbR | Payout detail | inline (app/PayoutDetail.tsx) | — |
| JournalEntryRow | CbP | Journal entries | inline (app/Posting.tsx) | — |
| ReconciliationRow | CbQ | Reconciliation | inline (app/SalesMatch.tsx) | — |
| DailySalesRow | CbV | Daily sales | inline (app/DailySales.tsx) | — |
| DayBlock | CbW | Daily sales | inline (app/DailySales.tsx) | — |
| JournalHeader | CbS | Sales / payout journal | inline (app/JournalDetail.tsx) | — |
| JournalGroupRow | CbT | Sales journal | inline (app/JournalDetail.tsx) | — |
| JournalLine | CbU | Sales / payout journal | inline (app/JournalDetail.tsx) | — |
| ReportRow | Cb13 | Profit & loss | inline (app/Reports.tsx) | — |
| CalendarDay | CbY | Bank reconciliation | `BankCalendar` (app/BankCalendar.tsx) | — |
| SourceMark | CbX | Bank reconciliation | `.bc-srcs` | — |
| MonthProgress | CbZ | Bank reconciliation | inline (app/BankRec.tsx) | — |
| BankLineItem | Cb11 | Bank reconciliation | `.bc-line` | — |
| MatchCandidate | Cb12 | Match manually | `ManualMatch` (app/ManualMatch.tsx) | — |
| RecentReportItem | Cb14 | Reports overview | inline (app/Reports.tsx) | — |
| TemplateCard | Cb15 | Reports overview | inline (app/Reports.tsx) | — |
| DeckCard | Cb16 | Decks | inline (app/Reports.tsx) | — |
| PromptBox | Cb17 | Ask Ronin | `AskRonin` (app/Reports.tsx) | — |

Canvas-only (not for code): SectionHeading (Cb19), Swatch (Cb1A).
