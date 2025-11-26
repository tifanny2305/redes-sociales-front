import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './registro.component.html',
  styleUrl: './registro.component.css'
})
export class RegistroComponent {
  datos = {
    nombre: '',
    email: '',
    password: ''
  };

  constructor(private authService: AuthService, private router: Router) {}

  onRegistro() {
    this.authService.registro(this.datos).subscribe({
      next: (res) => {
        alert('Usuario creado correctamente. Ahora inicia sesión.');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        alert('Error al registrar: ' + (err.error.detail || 'Error desconocido'));
      }
    });
  }
}