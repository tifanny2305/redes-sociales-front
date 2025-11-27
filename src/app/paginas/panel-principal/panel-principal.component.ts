import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../servicios/api.service';
import { UtilidadesService } from '../../servicios/utilidades.service';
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
  
  promptUsuario: string = '';
  cargando: boolean = false;
  tiktokConectado: boolean = false;
  
  // === VARIABLES PARA PUBLICAR (Tu lógica existente) ===
  generaciones: any = {}; 
  redesSeleccionadas: { [key: string]: boolean } = {};
  estadoPublicacion: { [key: string]: string } = {};

  // === VARIABLES DEL CHAT ===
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
    this.cargarHistorial();
  }

  cerrarSesion() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  verificarTokens() {
    this.apiService.obtenerEstadoTokens().subscribe({
      next: (data) => {
        this.tiktokConectado = data.redes_conectadas.includes('tiktok');
        console.log('Estado redes:', data.redes_conectadas);
      },
      error: (e) => console.error('Error verificando tokens:', e),
    });
  }

  manejarConexionTikTok() {
    if (this.tiktokConectado) return;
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
    this.generaciones = {};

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

    this.mensajesChatActual.push({ rol: 'user', contenido: this.promptUsuario });
    
    const promptTemp = this.promptUsuario;
    this.promptUsuario = ''; 
    this.cargando = true;
    
    setTimeout(() => this.scrollToBottom(), 100);

    this.apiService.generarContenido(promptTemp, ['facebook', 'instagram', 'linkedin', 'whatsapp'])
      .subscribe({
        next: (respuestaGenerada) => {
          
          this.mensajesChatActual.push({
            rol: 'assistant',
            contenidoParseado: respuestaGenerada
          });

          this.generaciones = respuestaGenerada;
          this.marcarTodasLasRedes(); 

          this.cargando = false;
          this.cargarHistorial();
          setTimeout(() => this.scrollToBottom(), 100);
        },
        error: () => {
          this.cargando = false;
          alert('Error generando respuesta');
        }
      });
  }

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
  
  obtenerKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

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
          const urlCompleta = this.apiService.obtenerUrlImagen(
            datos.media_info.archivo_path
          );

          const archivo = await this.utilidades.urlAArchivo(
            urlCompleta,
            `upload_${red}.dat`
          );
          formData.append('archivo', archivo);
        } else {

        }

        await this.apiService.publicarContenido(formData).toPromise();

        this.estadoPublicacion[red] = 'exito';
      } catch (error) {
        console.error(`Error publicando en ${red}:`, error);
        this.estadoPublicacion[red] = 'error';
      }
    }
  }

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
