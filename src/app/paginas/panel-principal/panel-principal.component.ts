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
import { LucideAngularModule, Send, UploadCloud, MessageSquare, Settings, LogOut } from 'lucide-angular';

@Component({
  selector: 'app-panel-principal',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    TarjetaRedSocialComponent, 
    LucideAngularModule
  ],
  templateUrl: './panel-principal.component.html',
  styleUrl: './panel-principal.component.css'
})
export class PanelPrincipalComponent implements OnInit {
  
  // Variables del Usuario y Generación
  promptUsuario: string = '';
  cargando: boolean = false;
  generaciones: any = {}; 
  
  // Control de Selección y Estado
  redesSeleccionadas: {[key: string]: boolean} = {};
  estadoPublicacion: {[key: string]: string} = {};
  
  // Estado de conexión con Redes (Tokens)
  tiktokConectado: boolean = false;

  // Iconos
  readonly IconSend = Send;
  readonly IconUpload = UploadCloud;
  readonly IconMsg = MessageSquare;
  readonly IconSettings = Settings;
  readonly IconLogOut = LogOut; // Nuevo icono para salir

  constructor(
    private apiService: ApiService,
    private utilidades: UtilidadesService,
    private authService: AuthService, // <--- INYECTAMOS AUTH
    private router: Router
  ) {}

  ngOnInit() {
    this.verificarTokens();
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
        console.log("Estado redes:", data.redes_conectadas);
      },
      error: (e) => console.error("Error verificando tokens:", e)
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
      error: (err) => alert("Error al iniciar conexión con TikTok")
    });
  }

  // ==========================================
  // 3. LÓGICA DE GENERACIÓN (IA)
  // ==========================================
  generar() {
    if (!this.promptUsuario.trim()) return;
    
    this.cargando = true;
    this.generaciones = {}; 
    this.estadoPublicacion = {};
    
    // Enviamos el prompt y las redes deseadas
    this.apiService.generarContenido(this.promptUsuario, ["tiktok", "linkedin", "facebook", "instagram"])
      .subscribe({
        next: (data) => {
          this.generaciones = data;
          // Marcamos todas como seleccionadas por defecto
          Object.keys(data).forEach(red => {
            this.redesSeleccionadas[red] = true;
            this.estadoPublicacion[red] = 'inactivo';
          });
          this.cargando = false;
        },
        error: (err) => {
          console.error(err);
          this.cargando = false;
          alert('Error generando contenido. Verifica tu backend.');
        }
      });
  }

  // ==========================================
  // 4. LÓGICA DE PUBLICACIÓN
  // ==========================================
  async publicarMasivo() {
    const redesAEnviar = this.listaRedes.filter(red => this.redesSeleccionadas[red]);
    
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
        formData.append('hashtags', datos.hashtags ? datos.hashtags.join(',') : '');

        // Procesar Archivo (Imagen/Video)
        if (datos.media_info?.archivo_path) {
            // Convertimos la ruta relativa (outputs/...) a URL completa
            const urlCompleta = this.apiService.obtenerUrlImagen(datos.media_info.archivo_path);
            
            // Descargamos el archivo como BLOB para re-enviarlo
            // (Esto es necesario porque el navegador no tiene acceso directo al archivo local del servidor)
            const archivo = await this.utilidades.urlAArchivo(urlCompleta, `upload_${red}.dat`);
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
    return Object.values(this.redesSeleccionadas).filter(v => v).length;
  }
  
  alternarSeleccion(red: string) {
    this.redesSeleccionadas[red] = !this.redesSeleccionadas[red];
  }

  actualizarTexto(evento: {plataforma: string, texto: string}) {
    if (this.generaciones[evento.plataforma]) {
      this.generaciones[evento.plataforma].text = evento.texto;
    }
  }
}