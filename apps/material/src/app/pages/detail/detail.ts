import { Component, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import {
  LucideBookOpenText,
  LucideCalendarDays,
  LucideClock,
  LucideHeadphones,
  LucideLanguages,
} from '@lucide/angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { SinglePricePipe } from '@core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookService, ConfigurationService } from '@service';
import { UXService } from '../../services/ux-service';
import { Store } from '@ngrx/store';
import { AppStateRoot, CartActions, CartStateRoot, selectProductType } from '@ngrx';
import { toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-detail',
  templateUrl: './detail.html',
  styleUrl: './detail.css',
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
    SinglePricePipe,
    RouterLink,
    MatButton,
    MatProgressSpinner,
  ],
})
export class Detail {
  private route = inject(ActivatedRoute);
  private bookService = inject(BookService);
  private readonly appStore = inject(Store<AppStateRoot & CartStateRoot>);
  config = inject(ConfigurationService);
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
        this.bookService.getOne(
          params['id'],
          this.appStore.selectSignal(selectProductType)(),
        ),
      ),
    ),
  );

  handleCartAction() {
    const currentBook = this.book();
    if (currentBook) {
      if (this.ux.isInCart(currentBook)) {
        this.appStore.dispatch(
          CartActions.removeItem({ productId: currentBook.id }),
        );
      } else {
        this.appStore.dispatch(CartActions.addToCart({ product: currentBook }));
      }
    }
  }
}
