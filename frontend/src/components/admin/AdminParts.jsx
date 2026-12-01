/**
 * src/components/admin/AdminParts.jsx – building blocks shared by every admin page.
 *
 * WHAT: DataTable (a configurable table), StatCard (one KPI number), PageHeader
 *       (page title + action buttons) and LoadError (a failed load + "Try again").
 * WHY:  The admin panel is mostly "lists of things with actions". Describing a table as DATA
 *       (an array of column definitions) means each page only says WHAT to show; the HOW
 *       (loading rows, empty message, horizontal scroll on phones) lives here once.
 * UI:   shadcn/ui Table inside a Card; StatCard and LoadError are shadcn Cards too.
 * USED BY: every page in pages/admin/.
 * SEE: docs/concepts/19-data-tables-admin-ux-charts.md
 */
import { cn } from 'cn';
import { Button as UIButton } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import Skeleton from '../common/Skeleton';

/**
 * A table driven by a list of column definitions.
 *
 * columns: [{ key, label, render?: (row) => JSX, className? }]
 *   - `key`    the property to show (and React's key for the cell)
 *   - `render` optional: custom content (a link, a badge, buttons…) instead of row[key]
 * rows:     the objects to show, one per table row
 * loading:  true → 5 rows of grey skeleton bars instead of data
 * rowKey:   which property is unique per row (Mongo's `_id` by default)
 */
export function DataTable({
  columns,
  rows,
  loading = false,
  emptyText = 'Nothing to show',
  rowKey = '_id',
  caption,
}) {
  return (
    // The shadcn Table scrolls sideways on a phone instead of squashing the columns
    <Card className="gap-0 overflow-hidden py-0">
      {/* aria-busy tells screen readers "this table is still loading" */}
      <Table className="min-w-[640px] text-left" aria-busy={loading || undefined}>
        {/* A caption names the table for screen readers; sr-only hides it visually */}
        {caption && <TableCaption className="sr-only">{caption}</TableCaption>}
        <TableHeader className="bg-muted/60 text-xs tracking-wide uppercase">
          <TableRow className="hover:bg-transparent">
            {columns.map((c) => (
              // scope="col" links each header to the cells below it (a11y)
              <TableHead
                key={c.key}
                scope="col"
                className={cn('h-11 px-4 font-semibold text-muted-foreground', c.className)}
              >
                {c.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* 1) Loading: placeholder rows keep the table's height, so the page doesn't jump */}
          {loading &&
            Array.from({ length: 5 }, (_, i) => (
              <TableRow key={i} data-testid="skeleton-row">
                {columns.map((c) => (
                  <TableCell key={c.key} className="px-4 py-3">
                    <Skeleton className="h-4" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          {/* 2) Empty: one wide cell (colSpan = all columns) with a friendly message */}
          {!loading && rows.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length}
                className="px-4 py-10 text-center text-muted-foreground"
              >
                {emptyText}
              </TableCell>
            </TableRow>
          )}
          {/* 3) Data: one <tr> per row, one <td> per column */}
          {!loading &&
            rows.map((row) => (
              <TableRow key={row[rowKey]}>
                {columns.map((c) => (
                  <TableCell key={c.key} className={cn('px-4 py-3 whitespace-normal', c.className)}>
                    {c.render ? c.render(row) : row[c.key]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </Card>
  );
}

// One KPI ("key performance indicator"): a label, a big number and an optional icon
export function StatCard({ label, value, icon: Icon, tone = 'text-primary bg-blue-50' }) {
  return (
    <Card className="flex-row items-center gap-4 p-4">
      {Icon && (
        <div className={cn('rounded-lg p-3', tone)}>
          <Icon size={22} aria-hidden="true" />
        </div>
      )}
      <div>
        <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
        <p className="text-xl font-bold">{value}</p>
      </div>
    </Card>
  );
}

// The page title on the left, the page's main actions (children) on the right
export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl sm:text-3xl">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

// A failed load: say what went wrong and offer "Try again" (role="alert" is read out at once)
export function LoadError({ message, onRetry }) {
  return (
    <Card role="alert" className="mb-4 flex-row flex-wrap items-center gap-3 p-4 text-sm">
      <span className="text-danger">{message}</span>
      {onRetry && (
        <UIButton type="button" variant="link" onClick={onRetry} className="h-auto p-0">
          Try again
        </UIButton>
      )}
    </Card>
  );
}
