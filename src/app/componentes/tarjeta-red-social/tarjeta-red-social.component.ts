import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common'; // Para ngClass, ngIf
import { FormsModule } from '@angular/forms';   // Para [(ngModel)]
import { ApiService } from '../../servicios/api.service';
import { LucideAngularModule, Edit2, Check, X, Loader2 } from 'lucide-angular';

@Component({
  selector: 'app-tarjeta-red-social',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './tarjeta-red-social.component.html',
  styleUrl: './tarjeta-red-social.component.css'
})
export class TarjetaRedSocialComponent {
  @Input() plataforma: string = '';
  @Input() datos: any = {};
  @Input() seleccionada: boolean = true;
  @Input() estado: string = 'inactivo'; // 'inactivo', 'publicando', 'exito', 'error'

  @Output() alAlternar = new EventEmitter<string>();
  @Output() alActualizar = new EventEmitter<{plataforma: string, texto: string}>();

  editando: boolean = false;
  textoEditado: string = '';
  
  // Iconos para usar en el HTML
  readonly IconEdit = Edit2;
  readonly IconCheck = Check;
  readonly IconX = X;
  readonly IconLoader = Loader2;

  configuracion: any = {
    tiktok: { color: 'bg-black', etiqueta: 'TikTok' },
    linkedin: { color: 'bg-blue-700', etiqueta: 'LinkedIn' },
    instagram: { color: 'bg-pink-600', etiqueta: 'Instagram' },
    facebook: { color: 'bg-blue-600', etiqueta: 'Facebook' },
    whatsapp: { color: 'bg-green-500', etiqueta: 'WhatsApp' }
  };

  constructor(public apiService: ApiService) {}

  ngOnInit() {
    this.textoEditado = this.datos.text || '';
  }

  get configActual() {
    return this.configuracion[this.plataforma] || { color: 'bg-gray-500', etiqueta: this.plataforma };
  }

  activarEdicion() {
    this.textoEditado = this.datos.text;
    this.editando = true;
  }

  guardar() {
    this.alActualizar.emit({ plataforma: this.plataforma, texto: this.textoEditado });
    this.editando = false;
  }

  cancelar() {
    this.textoEditado = this.datos.text;
    this.editando = false;
  }
}