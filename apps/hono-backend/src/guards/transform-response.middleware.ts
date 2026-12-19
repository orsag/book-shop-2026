// src/guards/transform-response.middleware.ts
import { MiddlewareHandler } from 'hono';
import { ApiResponse } from '@store/libs';
import { HonoEnv } from './types';

const isAlreadyWrapped = (body: unknown): boolean =>
  typeof body === 'object' &&
  body !== null &&
  'data' in body &&
  'timestamp' in body &&
  'statusCode' in body;

/**
 * Hono equivalent of the NestJS TransformInterceptor: wraps every successful
 * JSON response in the ApiResponse envelope { data, timestamp, statusCode }.
 *
 * Error responses (status >= 400) are left untouched, mirroring NestJS where
 * exceptions bypass the interceptor. Set `c.set('skipTransform', true)` to opt
 * out of wrapping for a specific response.
 */
export const transformResponseMiddleware: MiddlewareHandler<HonoEnv> = async (
  c,
  next,
) => {
  await next();

  // Post-process the finished response instead of patching c.json
  // (c.json is read-only in Hono 5).
  const res = c.res;
  const isJson = res.headers.get('content-type')?.includes('application/json');
  if (c.get('skipTransform') || res.status >= 400 || !isJson) return;

  const body: unknown = await res.clone().json();
  if (isAlreadyWrapped(body)) return;

  const envelope: ApiResponse<unknown> = {
    data: body ?? null,
    timestamp: new Date().toISOString(),
    statusCode: res.status,
  };

  const headers = new Headers(res.headers);
  headers.delete('content-length'); // body size changes
  // Reset first: the c.res setter would otherwise copy the old headers
  // (including the stale content-length) onto the new response.
  c.res = undefined;
  c.res = new Response(JSON.stringify(envelope), {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
};
