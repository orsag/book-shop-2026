import { Component, computed, inject, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CreateProductDto } from '@api';
import { AppStore } from '@store';
import { PaginationAccumulatorService } from '@service';
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  filterFn_weakEquals,
  functionalUpdate,
  injectTable,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/angular-table';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import { TranslocoDirective } from '@jsverse/transloco';
import {
  LucideChevronsRight,
  LucideImagePlus,
  LucidePencil,
  LucideTrash,
} from '@lucide/angular';
import { SinglePricePipe } from '@core';
import { AdminPagination } from '../admin-pagination/admin-pagination';
import { AdminFilter } from '../admin-filter/admin-filter';

// Registered once (stable reference) – v9 only exposes APIs/state for registered features.
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
    weakEquals: filterFn_weakEquals,
  },
  columnVisibilityFeature,
  rowSelectionFeature,
});

// In v9 the first generic of ColumnDef is the feature registry, not the row type.
// The column helper carries both, so accessorFn rows are typed as CreateProductDto.
const columnHelper = createColumnHelper<typeof features, CreateProductDto>();

type StatusFilter = 'available' | 'soldOut';

@Component({
  selector: 'app-product-table',
  standalone: true,
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    TranslocoDirective,
    LucideTrash,
    LucidePencil,
    LucideImagePlus,
    LucideChevronsRight,
    SinglePricePipe,
    NgClass,
    AdminPagination,
    AdminFilter,
  ],
  templateUrl: './product-table-tns.html',
})
export class ProductTableTns {
  readonly appStore = inject(AppStore);
  private readonly accumulator = inject(PaginationAccumulatorService);

  readonly edit = output<CreateProductDto>();
  readonly remove = output<CreateProductDto>();
  readonly editCover = output<CreateProductDto>();

  readonly accumulatedProducts$ = this.accumulator.accumulate(
    this.appStore.productsResource,
    computed(() => ({
      page: this.appStore.filters().page,
      append: this.appStore.appendMode(),
    })),
    (res) => res?.data ?? [],
  );

  readonly products = toSignal(this.accumulatedProducts$, {
    initialValue: [] as CreateProductDto[],
  });

  readonly dynamicColumns = computed(() =>
    this.appStore.isBook()
      ? { columnOne: 'book_table.publisher', columnTwo: 'book_table.isbn' }
      : { columnOne: 'book_table.brand', columnTwo: 'book_table.category' },
  );

  // Local UI state for toolbar controls (controlled by signals)
  readonly sorting = signal<SortingState>([]);
  readonly columnFilters = signal<ColumnFiltersState>([]);
  readonly columnVisibility = signal<ColumnVisibilityState>({});
  readonly rowSelection = signal<RowSelectionState>({});

  readonly columns = computed(() => {
    const meta = this.dynamicColumns();
    const isBook = this.appStore.isBook();

    return columnHelper.columns([
      columnHelper.display({
        id: 'select',
        header: '',
        enableSorting: false,
        enableColumnFilter: false,
        enableHiding: false,
      }),
      columnHelper.accessor((row) => row.name, {
        id: 'name',
        header: 'book_table.title',
        sortFn: 'alphanumeric',
        filterFn: 'includesString',
      }),
      columnHelper.accessor(
        (row) =>
          isBook
            ? (row.bookDetails?.publisher ?? '')
            : (row.gameDetails?.brand ?? row.gastroDetails?.brand ?? ''),
        {
          id: 'colOne',
          header: meta.columnOne,
          sortFn: 'alphanumeric',
          filterFn: 'includesString',
        },
      ),
      columnHelper.accessor(
        (row) =>
          isBook
            ? (row.bookDetails?.isbn ?? '')
            : (row.gameDetails?.category ?? row.gastroDetails?.category ?? ''),
        {
          id: 'colTwo',
          header: meta.columnTwo,
          sortFn: 'alphanumeric',
          filterFn: 'includesString',
        },
      ),
      columnHelper.accessor((row) => row.availableCount, {
        id: 'availableCount',
        header: 'book_table.stock',
        sortFn: 'basic',
        filterFn: 'weakEquals',
      }),
      columnHelper.accessor((row) => row.price, {
        id: 'price',
        header: 'book_table.price',
        sortFn: 'basic',
        filterFn: 'weakEquals',
      }),
      columnHelper.accessor('isAvailable', {
        id: 'status',
        header: 'book_table.status',
        sortFn: 'basic',
        // Filter value is the select's 'available' | 'soldOut'. A custom fn is
        // needed: built-in 'equals' auto-removes falsy values, so filtering
        // by `false` (sold out) would be dropped.
        filterFn: (row, columnId, filterValue: StatusFilter) =>
          row.getValue<boolean>(columnId) === (filterValue === 'available'),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'book_table.actions',
        enableSorting: false,
        enableColumnFilter: false,
        enableHiding: false,
      }),
    ]);
  });

  readonly table = injectTable(() => ({
    key: 'product-table',
    features,
    data: this.products(),
    columns: this.columns(),
    getRowId: (row) => String(row.id),
    state: {
      sorting: this.sorting(),
      columnFilters: this.columnFilters(),
      columnVisibility: this.columnVisibility(),
      rowSelection: this.rowSelection(),
    },
    onSortingChange: (updater) =>
      this.sorting.update((old) => functionalUpdate(updater, old)),
    onColumnFiltersChange: (updater) =>
      this.columnFilters.update((old) => functionalUpdate(updater, old)),
    onColumnVisibilityChange: (updater) =>
      this.columnVisibility.update((old) => functionalUpdate(updater, old)),
    onRowSelectionChange: (updater) =>
      this.rowSelection.update((old) => functionalUpdate(updater, old)),
  }));

  handleEdit(book: CreateProductDto) {
    this.edit.emit(book);
  }

  handleEditCover(book: CreateProductDto) {
    this.editCover.emit(book);
  }

  handleDelete(book: CreateProductDto) {
    this.remove.emit(book);
  }
}
