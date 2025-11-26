import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8000'; // Tu backend FastAPI

  constructor(private http: HttpClient, private router: Router) { }

  // 1. REGISTRO
  registro(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/registro`, datos);
  }

  // 2. LOGIN
  login(credenciales: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/login`, credenciales).pipe(
      tap(response => {
        // Guardamos el token si la respuesta es exitosa
        if (response.access_token) {
          localStorage.setItem('token', response.access_token);
          localStorage.setItem('usuario', response.usuario);
        }
      })
    );
  }

  // 3. LOGOUT
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.router.navigate(['/login']);
  }

  // 4. VERIFICAR SI ESTÁ LOGUEADO
  estoyLogueado(): boolean {
    return !!localStorage.getItem('token');
  }

  // 5. OBTENER TOKEN (Para enviarlo en los headers después)
  getToken(): string | null {
    return localStorage.getItem('token');
  }
}