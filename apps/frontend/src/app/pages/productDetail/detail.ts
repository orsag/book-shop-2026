import { Component, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { BookService } from '@service';
import { AppStore, CartStore } from '@store';
import {
  LucideClock,
  LucideLanguages,
  LucideHeadphones,
  LucideBookOpenText,
  LucideCalendarDays,
} from '@lucide/angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { UXService } from '@service';
import { SinglePricePipe, RedFocusDirective } from '@core';
import { OverlayComponent } from '@component';

@Component({
  selector: 'app-detail',
  imports: [
    CommonModule,
    CurrencyPipe,
    DatePipe,
    LucideBookOpenText,
    LucideCalendarDays,
    TranslocoDirective,
    LucideHeadphones,
    LucideClock,
    LucideLanguages,
    OverlayComponent,
    RedFocusDirective,
    SinglePricePipe,
    RouterLink,
  ],
  templateUrl: './detail.html',
})
export class Detail {
  private route = inject(ActivatedRoute);
  private bookService = inject(BookService);
  private cartStore = inject(CartStore);
  readonly store = inject(AppStore);
  ux = inject(UXService);
  isHovered = signal(false);

  /**
   * Errors are intentionally not caught here: `toSignal` rethrows them when the
   * signal is read in the template, and the router error boundary
   * (`withErrorBoundaries` + route `errorComponent`) renders `ProductError`.
   */
  book = toSignal(
    this.route.params.pipe(
      switchMap((params) =>
        this.bookService.getOne(params['id'], this.store.currentType()),
      ),
    ),
  );

  handleCartAction() {
    const currentBook = this.book();
    if (currentBook) {
      if (this.ux.isInCart(currentBook)) {
        this.cartStore.removeItem(currentBook.id);
      } else {
        this.cartStore.addToCart(currentBook);
      }
    }
  }
}
