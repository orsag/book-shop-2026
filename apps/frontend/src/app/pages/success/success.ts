import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { CreatedOrderItem, OrderService } from '@service';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { TotalPricePipe, SinglePricePipe, RedFocusDirective } from '@core';
import {
  LucideChessQueen,
  LucideShoppingBasket,
  LucideCircleUserRound,
  LucideFaceSlightlyFrowning,
} from '@lucide/angular';

@Component({
  selector: 'app-success',
  imports: [
    CommonModule,
    RouterModule,
    LucideChessQueen,
    LucideShoppingBasket,
    LucideCircleUserRound,
    CurrencyPipe,
    TotalPricePipe,
    SinglePricePipe,
    RedFocusDirective,
    LucideFaceSlightlyFrowning,
  ],
  templateUrl: './success.html',
  styleUrl: './success.css',
})
export class Success {
  private orderService = inject(OrderService);

  id = input.required<string>();

  // Re-fetches automatically whenever the route :id changes (component reuse).
  // An empty id yields `undefined` params, which keeps the resource idle.
  readonly orderResource = rxResource({
    params: () => this.id() || undefined,
    stream: ({ params: id }) => this.orderService.getOrderById(id),
  });

  // value() throws while the resource is in error state, so guard with hasValue().
  order = computed(() =>
    this.orderResource.hasValue() ? this.orderResource.value() : null,
  );
  orderItems = computed<CreatedOrderItem[]>(
    () => (this.order()?.items as CreatedOrderItem[]) ?? [],
  );
  isLoading = this.orderResource.isLoading;
}
