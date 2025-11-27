import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://localhost:8000';
  // ❌ ELIMINADO: private userId = 'api-user'; (Ya no lo necesitamos)

  constructor(private http: HttpClient) { }

  private obtenerHeaders(): HttpHeaders {
    const token = localStorage.getItem('auth_token'); // O como hayas llamado a tu key en el login
    let headers = new HttpHeaders();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  // Obtener lista de chats (Sidebar)
  obtenerHistorialChats() {
    return this.http.get<any[]>(`${this.apiUrl}/historial/chats`, { headers: this.obtenerHeaders() });
  }

  // Obtener mensajes de un chat (Al hacer clic)
  obtenerMensajesDeChat(chatId: number) {
    return this.http.get<any[]>(`${this.apiUrl}/historial/chats/${chatId}/mensajes`, { headers: this.obtenerHeaders() });
  }

  // 1. GENERAR CONTENIDO
  // El backend espera: { "contenido": "...", "target_networks": [...] }
  generarContenido(prompt: string, redes: string[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/generar`, {
      contenido: prompt,
      target_networks: redes
    });
  }

  // 2. PUBLICAR
  publicarContenido(formData: FormData): Observable<any> {
    // El interceptor añadirá el Header Authorization automáticamente
    return this.http.post(`${this.apiUrl}/publicar`, formData);
  }

  // 3. VERIFICAR TOKENS
  obtenerEstadoTokens(): Observable<any> {
    // ✅ CORREGIDO: Ruta actualizada a '/tokens/estado' sin ID en la URL
    return this.http.get(`${this.apiUrl}/tokens/estado`);
  }

  // 4. INICIAR CONEXIÓN TIKTOK
  conectarTikTok(): Observable<any> {
    // ✅ CORREGIDO: Ruta limpia. El backend saca el ID del token.
    return this.http.get(`${this.apiUrl}/tiktok/conectar`);
  }
  
  // Helper para URL de imágenes
  obtenerUrlImagen(pathRelativo: string): string {
    if (!pathRelativo) return '';
    if (pathRelativo.startsWith('http')) return pathRelativo;
    return `${this.apiUrl}/${pathRelativo}`;
  }
}