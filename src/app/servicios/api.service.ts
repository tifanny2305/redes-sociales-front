import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://localhost:8000';

  constructor(private http: HttpClient) { }

  private obtenerHeaders(): HttpHeaders {
    const token = localStorage.getItem('auth_token');
    let headers = new HttpHeaders();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  obtenerHistorialChats() {
    return this.http.get<any[]>(`${this.apiUrl}/historial/chats`, { headers: this.obtenerHeaders() });
  }

  obtenerMensajesDeChat(chatId: number) {
    return this.http.get<any[]>(`${this.apiUrl}/historial/chats/${chatId}/mensajes`, { headers: this.obtenerHeaders() });
  }

  generarContenido(prompt: string, redes: string[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/generar`, {
      contenido: prompt,
      target_networks: redes
    });
  }

  publicarContenido(formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/publicar`, formData);
  }

  obtenerEstadoTokens(): Observable<any> {
    return this.http.get(`${this.apiUrl}/tokens/estado`);
  }

  conectarTikTok(): Observable<any> {
    return this.http.get(`${this.apiUrl}/tiktok/conectar`);
  }
  
  obtenerUrlImagen(pathRelativo: string): string {
    if (!pathRelativo) return '';
    if (pathRelativo.startsWith('http')) return pathRelativo;
    return `${this.apiUrl}/${pathRelativo}`;
  }
}