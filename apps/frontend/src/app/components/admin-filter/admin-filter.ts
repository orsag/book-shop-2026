import {
  Component,
  computed,
  debounced,
  effect,
  inject,
  linkedSignal,
  untracked,
} from '@angular/core';
import { AppStore } from '@store';
import { BookFilters } from '@store/libs';
import {
  CATEGORIES,
  GAME_CATEGORIES,
  GASTRO_CATEGORIES,
} from '@store/shared-models';
import { TranslocoDirective } from '@jsverse/transloco';
import { BlueFocusDirective, NoFocusJumpDirective } from '@core';
import { LucideSearch } from '@lucide/angular';

/**
 * Compact search + category filter for the admin product table toolbar.
 * Same behaviour as the search in <app-filter> (500 ms debounce, synced with
 * the store), but without search history and without a submit button.
 */
@Component({
  selector: 'app-admin-filter',
  imports: [
    TranslocoDirective,
    LucideSearch,
    BlueFocusDirective,
    NoFocusJumpDirective,
  ],
  templateUrl: './admin-filter.html',
})
export class AdminFilter {
  readonly store = inject(AppStore);

  // Local copy of the store filters; resets whenever the store changes.
  readonly filters = linkedSignal<BookFilters>(() => {
    const f = this.store.filters();
    return {
      type: f.type,
      search: f.search,
      category: f.category,
      isDiscounted: f.isDiscounted,
    };
  });

  readonly debouncedFilters = debounced(this.filters, 500);

  readonly categories = computed(() => {
    if (this.store.isGame()) return GAME_CATEGORIES;
    if (this.store.isGastro()) return GASTRO_CATEGORIES;
    return CATEGORIES;
  });

  constructor() {
    effect(() => {
      const debouncedVal = this.debouncedFilters.value();

      untracked(() => {
        // Only submit when the search actually differs from the store.
        // Unlike <app-filter>, an empty search is applied too - there is no
        // submit button here, so clearing the box must reset the results.
        if (debouncedVal.search !== this.store.filters().search) {
          this.store.updateFilters(debouncedVal);
        }
      });
    });
  }

  updateSearch(search: string) {
    this.filters.update((f) => ({ ...f, search }));
  }

  // Select change applies immediately - no confirm button.
  updateCategory(category: string) {
    this.filters.update((f) => ({ ...f, category: category || null }));
    this.store.updateFilters(this.filters());
  }
}
