import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { map } from 'rxjs/operators';

function isWrappedResponse(body: unknown): body is { data: unknown } {
  return body !== null && typeof body === 'object' && 'data' in body;
}

export const responseInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    map(event => {
      if (event instanceof HttpResponse && isWrappedResponse(event.body)) {
        return event.clone({ body: event.body.data });
      }
      return event;
    })
  );
};
