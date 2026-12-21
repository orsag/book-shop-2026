import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardContent } from '@angular/material/card';

@Component({
  selector: 'app-product-error',
  imports: [RouterLink, TranslocoDirective, MatButton, MatCard, MatCardContent],
  templateUrl: './product-error.html',
  styleUrl: './product-error.css',
})
export class ProductError {
  /** Error caught by the router error boundary (provided via `withErrorBoundaries`). */
  readonly error = input<unknown>();
}
