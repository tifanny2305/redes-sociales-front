import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // obtiene el token del localStorage
  const token = localStorage.getItem('token');

  // si existe token, clonamos la petición y le agregamos el header
  if (token) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(authReq);
  }

  // si no hay token, dejamos pasar la petición tal cual
  return next(req);
};