import { Component, OnInit } from '@angular/core'; // Agregamos OnInit
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../servicios/api.service';
import { UtilidadesService } from '../../servicios/utilidades.service';
import { TarjetaRedSocialComponent } from '../../componentes/tarjeta-red-social/tarjeta-red-social.component';
import { LucideAngularModule, Send, UploadCloud, MessageSquare, Settings } from 'lucide-angular';

@Component({
  selector: 'app-panel-principal',
  standalone: true,
  imports: [CommonModule, FormsModule, TarjetaRedSocialComponent, LucideAngularModule],
  templateUrl: './panel-principal.component.html',
  styleUrl: './panel-principal.component.css'
})
export class PanelPrincipalComponent implements OnInit { // Implementamos OnInit
  promptUsuario: string = '';
  cargando: boolean = false;
  
  generaciones: any = {}; 
  redesSeleccionadas: {[key: string]: boolean} = {};
  estadoPublicacion: {[key: string]: string} = {};
  
  // Estado de los tokens
  tiktokConectado: boolean = false;

  readonly IconSend = Send;
  readonly IconUpload = UploadCloud;
  readonly IconMsg = MessageSquare;
  readonly IconSettings = Settings;

  constructor(
    private apiService: ApiService,
    private utilidades: UtilidadesService
  ) {}

  // AL INICIAR: Chequeamos si tenemos token de TikTok
  ngOnInit() {
    this.verificarTokens();
  }

  verificarTokens() {
    this.apiService.obtenerEstadoTokens().subscribe({
      next: (data) => {
        // data.redes_conectadas es un array ["tiktok", "facebook"]
        this.tiktokConectado = data.redes_conectadas.includes('tiktok');
      },
      error: (e) => console.error("Error verificando tokens", e)
    });
  }

  // Acción del botón "Activar TikTok"
  manejarConexionTikTok() {
    if (this.tiktokConectado) return; // Si ya está, no hacemos nada

    this.apiService.conectarTikTok().subscribe({
      next: (resp) => {
        if (resp.auth_url) {
          // Redirigimos al usuario a la página de login de TikTok
          window.location.href = resp.auth_url;
        }
      },
      error: (err) => alert("Error al iniciar conexión con TikTok")
    });
  }

  get listaRedes() {
    return Object.keys(this.generaciones);
  }

  get cantidadSeleccionada() {
    return Object.values(this.redesSeleccionadas).filter(v => v).length;
  }
  
  generar() {
    if (!this.promptUsuario.trim()) return;
    
    this.cargando = true;
    this.generaciones = {}; 
    this.estadoPublicacion = {};
    
    this.apiService.generarContenido(this.promptUsuario, ["tiktok", "linkedin", "facebook", "instagram"])
      .subscribe({
        next: (data) => {
          this.generaciones = data;
          Object.keys(data).forEach(red => {
            this.redesSeleccionadas[red] = true;
            this.estadoPublicacion[red] = 'inactivo';
          });
          this.cargando = false;
        },
        error: (err) => {
          console.error(err);
          this.cargando = false;
          alert('Error generando contenido. Revisa que el backend esté corriendo.');
        }
      });
  }

  // ... Aquí va tu método publicarMasivo() que ya tenías ...
   alternarSeleccion(red: string) {
    this.redesSeleccionadas[red] = !this.redesSeleccionadas[red];
  }

  actualizarTexto(evento: {plataforma: string, texto: string}) {
    if (this.generaciones[evento.plataforma]) {
      this.generaciones[evento.plataforma].text = evento.texto;
    }
  }

  async publicarMasivo() {
    const redesAEnviar = this.listaRedes.filter(red => this.redesSeleccionadas[red]);
    if (redesAEnviar.length === 0) return alert('Selecciona al menos una red');

    for (const red of redesAEnviar) {
      this.estadoPublicacion[red] = 'publicando';

      try {
        const datos = this.generaciones[red];
        const formData = new FormData();
        
        formData.append('red_social', red);
        formData.append('text', datos.text);
        formData.append('hashtags', datos.hashtags ? datos.hashtags.join(',') : '');

        if (datos.media_info?.archivo_path) {
          const urlCompleta = this.apiService.obtenerUrlImagen(datos.media_info.archivo_path);
          const archivo = await this.utilidades.urlAArchivo(urlCompleta, `upload_${red}.dat`);
          formData.append('archivo', archivo);
        } else {
             // Si no hay archivo, saltar o manejar error (depende de tu lógica)
             // Para simplificar, asumimos que siempre hay imagen/video generado
        }

        await this.apiService.publicarContenido(formData).toPromise();
        this.estadoPublicacion[red] = 'exito';

      } catch (error) {
        console.error(`Error en ${red}:`, error);
        this.estadoPublicacion[red] = 'error';
      }
    }
  }
}