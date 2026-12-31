import { CallHandler, ExecutionContext } from '@nestjs/common';
import { EMPTY } from 'rxjs';
import { SanitizeInterceptor } from './sanitize.interceptor';

describe('SanitizeInterceptor', () => {
  it('cleans text but leaves passwords unchanged', () => {
    const request = {
      body: {
        username: 'martin<script>alert(1)</script>',
        password: 'pa<ss>word1',
      },
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    new SanitizeInterceptor().intercept(context, {
      handle: () => EMPTY,
    } as CallHandler);

    expect(request.body).toEqual({
      username: 'martin',
      password: 'pa<ss>word1',
    });
  });
});
