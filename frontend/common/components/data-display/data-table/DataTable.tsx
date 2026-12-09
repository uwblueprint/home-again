"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
  type ColumnDef,
  type ColumnFiltersState,
  type VisibilityState,
  type Row,
  type RowData,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";

import { cn } from "@/common/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import {
  DataTableToolbar,
  type DataTableFilterConfig,
  type DataTableSortOption,
  type DataTableSubtabsConfig,
} from "./DataTableToolbar";
import { DataTablePagination } from "./DataTablePagination";

export type {
  DataTableFilterConfig,
  DataTableSubtabsConfig,
} from "./DataTableToolbar";
export type { DataTableFilterOption } from "./DataTableFacetedFilter";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface TableMeta<TData extends RowData> {
    /** Current search query, for highlighting matches in cells. */
    globalFilter?: string;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Extra classes for this column's header cell, e.g. a fixed width. */
    headerClassName?: string;
    /** Extra classes for this column's body cells, e.g. tighter padding. */
    cellClassName?: string;
  }
}

export type DataTableSortOptionConfig = DataTableSortOption & {
  /** TanStack sorting state applied when this option is selected. */
  sorting: SortingState;
};

/**
 * Case-insensitive substring match on one column's value. TanStack calls it
 * per searchable column and keeps the row if any column matches.
 */
function globalSubstringFilter<TData>(
  row: Row<TData>,
  columnId: string,
  filterValue: string
) {
  const search = filterValue.trim().toLowerCase();
  return String(row.getValue(columnId) ?? "")
    .toLowerCase()
    .includes(search);
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  loading?: boolean;
  error?: Error | null;
  emptyStateMessage?: string;
  searchPlaceholder?: string;
  filters?: DataTableFilterConfig[];
  /** Sort menu options; the first one is applied by default. */
  sortOptions?: DataTableSortOptionConfig[];
  header?: ReactNode;
  toolbarLeading?: ReactNode;
  toolbarActions?: React.ReactNode;
  /** Segmented tab bar on the left of the toolbar — rendered only when passed. */
  subtabs?: DataTableSubtabsConfig;
  onRowClick?: (row: TData) => void;
  /** Highlights this query in cells without filtering rows. */
  highlightQuery?: string;
  pageSize?: number;
  initialColumnVisibility?: VisibilityState;
  hideToolbar?: boolean;
  /**
   * Where the toolbar renders. "inside" (default) puts it in the table card;
   * "outside" puts it above the card, for pages whose design has the tabs,
   * search, filter and sort outside the card.
   */
  toolbarPlacement?: "inside" | "outside";
  hidePagination?: boolean;
  /**
   * Extra classes for the `<table>`, e.g. `table-fixed` so columns without a
   * width (set via `meta.headerClassName`) split the space equally instead
   * of sizing to their content.
   */
  tableClassName?: string;
  testId?: string;
}

function isSameSorting(a: SortingState, b: SortingState) {
  return (
    a.length === b.length &&
    a.every((entry, i) => entry.id === b[i].id && entry.desc === b[i].desc)
  );
}

export function DataTable<TData, TValue>({
  columns,
  data,
  loading = false,
  error = null,
  emptyStateMessage = "No results found",
  searchPlaceholder,
  filters,
  sortOptions,
  header,
  toolbarLeading,
  toolbarActions,
  subtabs,
  onRowClick,
  highlightQuery,
  pageSize = 10,
  initialColumnVisibility = {},
  hideToolbar = false,
  toolbarPlacement = "inside",
  hidePagination = false,
  tableClassName,
  testId = "data-table",
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>(
    sortOptions?.[0]?.sorting ?? []
  );
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    initialColumnVisibility
  );
  const [globalFilter, setGlobalFilter] = useState("");

  const tableColumns = onRowClick
    ? [
        ...columns,
        {
          id: "__chevron",
          enableSorting: false,
          enableHiding: false,
          header: () => null,
          cell: () => <ChevronRight className="size-6 text-foreground" />,
        } satisfies ColumnDef<TData, TValue>,
      ]
    : columns;

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: { sorting, columnFilters, columnVisibility, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: globalSubstringFilter,
    // TanStack's default skips a column whose first cell isn't a string or
    // number (e.g. empty). Columns opt out with `enableGlobalFilter: false`.
    getColumnCanGlobalFilter: () => true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
    meta: { globalFilter: highlightQuery ?? globalFilter },
  });

  // The checked option is whichever matches the current sorting (none if no
  // option does), so it stays right after a sortable column header is clicked.
  const activeSortValue =
    sortOptions?.find((option) => isSameSorting(option.sorting, sorting))
      ?.value ?? null;

  const handleSortChange = (value: string) => {
    const option = sortOptions?.find((item) => item.value === value);
    if (option) setSorting(option.sorting);
  };

  const handleSortReset = () => setSorting([]);

  const hasRows = table.getRowModel().rows.length > 0;
  // Hidden columns (e.g. filter- or sort-only ones) don't render cells.
  const visibleColumnCount = table.getVisibleLeafColumns().length;
  const trimmedSearch = globalFilter.trim();
  const showSearchEmpty = !loading && !error && !hasRows && !!trimmedSearch;
  const { pageIndex } = table.getState().pagination;

  const toolbar = hideToolbar ? null : (
    <DataTableToolbar
      table={table}
      searchPlaceholder={searchPlaceholder}
      filters={filters}
      sortOptions={sortOptions}
      sortValue={activeSortValue}
      onSortChange={sortOptions ? handleSortChange : undefined}
      onSortReset={sortOptions ? handleSortReset : undefined}
      leading={toolbarLeading}
      actions={toolbarActions}
      subtabs={subtabs}
    />
  );
  const toolbarOutside = toolbarPlacement === "outside";

  const card = (
    <div className="flex w-full flex-col gap-xl" data-testid={testId}>
      {header}

      {toolbarOutside ? null : toolbar}

      {showSearchEmpty ? (
        <DataTableSearchEmptyState query={trimmedSearch} />
      ) : (
        <>
          <Table className={tableClassName}>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="border-border">
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={cn(
                        "h-auto px-xs py-3.5 text-paragraph-small font-medium text-foreground",
                        header.column.columnDef.meta?.headerClassName
                      )}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                <DataTableSkeletonRows columns={visibleColumnCount} />
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={visibleColumnCount}
                    className="h-24 text-center text-destructive"
                  >
                    {error.message || "Error loading data"}
                  </TableCell>
                </TableRow>
              ) : hasRows ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    onClick={() => onRowClick?.(row.original)}
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onRowClick(row.original);
                            }
                          }
                        : undefined
                    }
                    role={onRowClick ? "button" : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    className={cn(
                      "border-border",
                      onRowClick && "cursor-pointer"
                    )}
                    data-testid={`${testId}-row-${row.index}`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "whitespace-nowrap px-xs py-3.5 text-paragraph-small text-foreground",
                          cell.column.columnDef.meta?.cellClassName
                        )}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={visibleColumnCount}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {emptyStateMessage}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {hidePagination ? null : (
            <DataTablePagination
              pageIndex={pageIndex}
              pageCount={table.getPageCount()}
              pageSize={pageSize}
              totalRows={table.getFilteredRowModel().rows.length}
              onPageChange={table.setPageIndex}
            />
          )}
        </>
      )}
    </div>
  );

  if (toolbarOutside && toolbar) {
    return (
      <div className="flex w-full flex-col gap-4xl">
        {toolbar}
        {card}
      </div>
    );
  }

  return card;
}

function DataTableSearchEmptyState({ query }: { query: string }) {
  return (
    <div
      className="flex min-h-[280px] flex-col items-center justify-center gap-xs rounded-xl border border-border px-xl py-2xl text-center"
      data-testid="data-table-search-empty"
    >
      <p className="text-heading-3 font-semibold text-muted-foreground">
        Search not found
      </p>
      <p className="text-paragraph-small text-muted-foreground">
        No results found for &apos;{query}&apos;
      </p>
    </div>
  );
}

function DataTableSkeletonRows({ columns }: { columns: number }) {
  return (
    <>
      {Array.from({ length: 5 }).map((_, rowIndex) => (
        <TableRow key={`skeleton-${rowIndex}`} className="border-border">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <TableCell
              key={`skeleton-${rowIndex}-${colIndex}`}
              className="h-12 px-xs py-0"
            >
              <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}
