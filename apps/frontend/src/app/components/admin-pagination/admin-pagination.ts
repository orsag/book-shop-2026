import { Component, computed, inject, linkedSignal } from '@angular/core';
import { AppStore } from '@store';
import { RedFocusDirective } from '@core';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
  selector: 'app-admin-pagination',
  imports: [RedFocusDirective, TranslocoDirective],
  templateUrl: './admin-pagination.html',
})
export class AdminPagination {
  readonly store = inject(AppStore);

  readonly isLoading = computed(() => this.store.productsResource.isLoading());

  /**
   * While the resource reloads, its value() is undefined, so the store's
   * totalPages/hasMorePage briefly drop to 0/false. Keep the last known
   * values during loading so the buttons stay put instead of flickering.
   */
  readonly totalPages = linkedSignal<
    { total: number; loading: boolean },
    number
  >({
    source: () => ({
      total: this.store.totalPages(),
      loading: this.isLoading(),
    }),
    computation: (src, prev) =>
      src.loading && prev ? prev.value : src.total,
  });

  readonly pageSizes = [20, 40, 60, 80] as const;
  readonly limit = computed(() => this.store.filters().limit);

  // updateFilters also resets to page 1, so we never land past the last page.
  setLimit(limit: number) {
    if (limit !== this.limit()) {
      this.store.updateFilters({ limit });
    }
  }

  readonly page = computed(() => this.store.filters().page);
  readonly hasPrev = computed(() => this.page() > 1);
  readonly hasNext = computed(() => this.page() < this.totalPages());
}
