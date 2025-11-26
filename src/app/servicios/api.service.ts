import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://192.168.1.13:8000';
  private userId = 'api-user';

  constructor(private http: HttpClient) { }

  // 1. GENERAR
  generarContenido(prompt: string, redes: string[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/generar`, {
      contenido: prompt,
      redes: redes,
    });
  }

  // 2. PUBLICAR
  publicarContenido(formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/publicar`, formData);
  }

  // 3. VERIFICAR TOKENS (Para el botón verde/rojo de TikTok)
  obtenerEstadoTokens(): Observable<any> {
    return this.http.get(`${this.apiUrl}/tokens/${this.userId}`);
  }

  // 4. INICIAR CONEXIÓN TIKTOK
  conectarTikTok(): Observable<any> {
    return this.http.get(`${this.apiUrl}/tiktok/login?user_id=${this.userId}`);
  }
  
  // Helper para URL de imágenes
  obtenerUrlImagen(pathRelativo: string): string {
    if (!pathRelativo) return '';
    // Si la ruta ya viene completa (http...), la devolvemos tal cual
    if (pathRelativo.startsWith('http')) return pathRelativo;
    // Si no, le pegamos el dominio del backend
    // OJO: Asegúrate que el backend devuelva "outputs/archivo.mp4"
    return `${this.apiUrl}/${pathRelativo}`;
  }
}