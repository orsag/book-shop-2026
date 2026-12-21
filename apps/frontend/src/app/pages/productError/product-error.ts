import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { RedFocusDirective } from '@core';

@Component({
  selector: 'app-product-error',
  imports: [RouterLink, TranslocoDirective, RedFocusDirective],
  templateUrl: './product-error.html',
})
export class ProductError {
  /** Error caught by the router error boundary (provided via `withErrorBoundaries`). */
  readonly error = input<unknown>();
}
