import { HttpParams } from '@angular/common/http';

export function toHttpParams(values: object): HttpParams {
  let params = new HttpParams();
  for (const [paramKey, paramValue] of Object.entries(values)) {
    if (paramValue != null && paramValue !== '') {
      params = params.set(paramKey, String(paramValue));
    }
  }
  return params;
}