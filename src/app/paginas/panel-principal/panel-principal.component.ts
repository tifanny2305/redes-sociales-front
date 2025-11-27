import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

// --- SERVICIOS ---
// Ajusta la ruta si 'auth.service' está en 'servicios' en lugar de 'services'
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../servicios/api.service';
import { UtilidadesService } from '../../servicios/utilidades.service';

// --- COMPONENTES Y UI ---
import { TarjetaRedSocialComponent } from '../../componentes/tarjeta-red-social/tarjeta-red-social.component';
import {
  LucideAngularModule,
  Send,
  UploadCloud,
  MessageSquare,
  Settings,
  LogOut,
} from 'lucide-angular';

@Component({
  selector: 'app-panel-principal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TarjetaRedSocialComponent,
    LucideAngularModule,
  ],
  templateUrl: './panel-principal.component.html',
  styleUrl: './panel-principal.component.css',
})
export class PanelPrincipalComponent implements OnInit {
  // === VARIABLES DE UI ===
  promptUsuario: string = '';
  cargando: boolean = false;
  tiktokConectado: boolean = false;
  
  // === VARIABLES PARA PUBLICAR (Tu lógica existente) ===
  generaciones: any = {}; 
  redesSeleccionadas: { [key: string]: boolean } = {};
  estadoPublicacion: { [key: string]: string } = {};

  // === VARIABLES DEL CHAT (Nuevo) ===
  listaChats: any[] = [];
  mensajesChatActual: any[] = [];
  chatSeleccionadoId: number | null = null;

  // Iconos
  readonly IconSend = Send;
  readonly IconUpload = UploadCloud;
  readonly IconMsg = MessageSquare;
  readonly IconSettings = Settings;
  readonly IconLogOut = LogOut; 

  constructor(
    private apiService: ApiService,
    private utilidades: UtilidadesService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.verificarTokens();
    this.cargarHistorial(); // <--- Cargar historial al inicio
  }

  // ==========================================
  // 1. GESTIÓN DE SESIÓN (LOGIN / LOGOUT)
  // ==========================================
  cerrarSesion() {
    this.authService.logout();
    // El servicio ya redirige, pero por seguridad forzamos navegación
    this.router.navigate(['/login']);
  }

  // ==========================================
  // 2. CONEXIÓN CON REDES (TIKTOK)
  // ==========================================
  verificarTokens() {
    // Llama al backend (/tokens/estado) que usa el Token JWT para saber quién eres
    this.apiService.obtenerEstadoTokens().subscribe({
      next: (data) => {
        // data.redes_conectadas es un array ej: ["tiktok", "facebook"]
        this.tiktokConectado = data.redes_conectadas.includes('tiktok');
        console.log('Estado redes:', data.redes_conectadas);
      },
      error: (e) => console.error('Error verificando tokens:', e),
    });
  }

  manejarConexionTikTok() {
    if (this.tiktokConectado) return;

    // Inicia el flujo OAuth. El backend devuelve la URL de autorización de TikTok
    this.apiService.conectarTikTok().subscribe({
      next: (resp) => {
        if (resp.auth_url) {
          window.location.href = resp.auth_url;
        }
      },
      error: (err) => alert('Error al iniciar conexión con TikTok'),
    });
  }

 cargarHistorial() {
    this.apiService.obtenerHistorialChats().subscribe(chats => {
      this.listaChats = chats;
    });
  }

  seleccionarChat(chatId: number) {
    this.chatSeleccionadoId = chatId;
    this.cargando = true;
    this.generaciones = {}; // Limpiar visualización actual

    this.apiService.obtenerMensajesDeChat(chatId).subscribe({
      next: (msgs) => {
        this.mensajesChatActual = msgs.map(m => {
          if (m.rol === 'assistant') {
            try {
              m.contenidoParseado = JSON.parse(m.contenido);
            } catch (e) { m.contenidoParseado = {}; }
          }
          return m;
        });

        // TRUCO: Actualizamos 'generaciones' con el ÚLTIMO mensaje de la IA
        // para que el botón de PUBLICAR funcione con este chat histórico.
        this.actualizarEstadoParaPublicar(); 
        
        this.cargando = false;
      },
      error: () => this.cargando = false
    });
  }

  nuevoChat() {
    this.chatSeleccionadoId = null;
    this.mensajesChatActual = [];
    this.generaciones = {};
    this.promptUsuario = '';
  }

  generar() {
    if (!this.promptUsuario.trim()) return;

    // 1. Mostrar mensaje usuario
    this.mensajesChatActual.push({ rol: 'user', contenido: this.promptUsuario });
    
    const promptTemp = this.promptUsuario;
    this.promptUsuario = ''; 
    this.cargando = true;
    
    // Scrollear al fondo (opcional, visual)
    setTimeout(() => this.scrollToBottom(), 100);

    // 2. Llamar API
    this.apiService.generarContenido(promptTemp, ['facebook', 'instagram', 'linkedin', 'whatsapp'])
      .subscribe({
        next: (respuestaGenerada) => {
          
          // 3. Mostrar respuesta IA
          this.mensajesChatActual.push({
            rol: 'assistant',
            contenidoParseado: respuestaGenerada
          });

          // 4. ACTUALIZAR ESTADO PARA PUBLICAR (Tu petición)
          // Esto llena 'this.generaciones' con lo nuevo para que el botón azul aparezca
          this.generaciones = respuestaGenerada;
          this.marcarTodasLasRedes(); 

          this.cargando = false;
          this.cargarHistorial(); // Refrescar lista lateral
          setTimeout(() => this.scrollToBottom(), 100);
        },
        error: () => {
          this.cargando = false;
          alert('Error generando respuesta');
        }
      });
  }

  // ==========================================
  // HELPERS DE CONEXIÓN (Chat -> Publicador)
  // ==========================================
  
  // Busca el último mensaje de la IA y prepara el panel de publicar
  actualizarEstadoParaPublicar() {
    const ultimoMensajeIA = [...this.mensajesChatActual].reverse().find(m => m.rol === 'assistant');
    if (ultimoMensajeIA && ultimoMensajeIA.contenidoParseado) {
      this.generaciones = ultimoMensajeIA.contenidoParseado;
      this.marcarTodasLasRedes();
    }
  }

  marcarTodasLasRedes() {
    this.redesSeleccionadas = {};
    this.estadoPublicacion = {};
    Object.keys(this.generaciones).forEach(red => {
      this.redesSeleccionadas[red] = true;
      this.estadoPublicacion[red] = 'inactivo';
    });
  }

  scrollToBottom() {
    const container = document.getElementById('chatContainer');
    if(container) container.scrollTop = container.scrollHeight;
  }
  
  // Helper para el template HTML
  obtenerKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

  // ==========================================
  // 4. LÓGICA DE PUBLICACIÓN
  // ==========================================
  async publicarMasivo() {
    const redesAEnviar = this.listaRedes.filter(
      (red) => this.redesSeleccionadas[red]
    );

    if (redesAEnviar.length === 0) {
      return alert('Selecciona al menos una red para publicar');
    }

    for (const red of redesAEnviar) {
      this.estadoPublicacion[red] = 'publicando';

      try {
        const datos = this.generaciones[red];
        const formData = new FormData();

        formData.append('red_social', red);
        formData.append('text', datos.text);
        formData.append(
          'hashtags',
          datos.hashtags ? datos.hashtags.join(',') : ''
        );

        // Procesar Archivo (Imagen/Video)
        if (datos.media_info?.archivo_path) {
          // Convertimos la ruta relativa (outputs/...) a URL completa
          const urlCompleta = this.apiService.obtenerUrlImagen(
            datos.media_info.archivo_path
          );

          // Descargamos el archivo como BLOB para re-enviarlo
          // (Esto es necesario porque el navegador no tiene acceso directo al archivo local del servidor)
          const archivo = await this.utilidades.urlAArchivo(
            urlCompleta,
            `upload_${red}.dat`
          );
          formData.append('archivo', archivo);
        } else {
          // Lógica opcional si no hay archivo (ej: post solo texto en LinkedIn)
        }

        // Enviamos al backend (El Interceptor añade el Token Auth automáticamente)
        await this.apiService.publicarContenido(formData).toPromise();

        this.estadoPublicacion[red] = 'exito';
      } catch (error) {
        console.error(`Error publicando en ${red}:`, error);
        this.estadoPublicacion[red] = 'error';
      }
    }
  }

  // ==========================================
  // 5. HELPERS DE LA VISTA
  // ==========================================
  get listaRedes() {
    return Object.keys(this.generaciones);
  }

  get cantidadSeleccionada() {
    return Object.values(this.redesSeleccionadas).filter((v) => v).length;
  }

  alternarSeleccion(red: string) {
    this.redesSeleccionadas[red] = !this.redesSeleccionadas[red];
  }

  actualizarTexto(evento: { plataforma: string; texto: string }) {
    if (this.generaciones[evento.plataforma]) {
      this.generaciones[evento.plataforma].text = evento.texto;
    }
  }
}
