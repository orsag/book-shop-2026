import { ErrorDetails, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ErrorCodes, ErrorService } from './error.handler';
import { LOGGER } from './logger.token';

/**
 * Global `onError` callback for `withErrorBoundaries`.
 *
 * Runs in the root injection context whenever a routed component throws and
 * the router error boundary renders the route's `errorComponent` instead.
 * Logs the error and shows a toast with a user-friendly message.
 */
export function handleRouteError(error: Error, details?: ErrorDetails): void {
  const logger = inject(LOGGER);
  const errorService = inject(ErrorService);

  logger.error(
    `Route error in ${details?.declarationType?.name ?? 'unknown component'}`,
    error,
  );

  const code =
    error instanceof HttpErrorResponse && error.status === 404
      ? ErrorCodes.PAGE_NOT_FOUND
      : ErrorCodes.NOT_FOUND;
  errorService.handleError(code);
}
