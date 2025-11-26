import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common'; // Si es standalone
import { FormsModule } from '@angular/forms'; // Importante para ngModel

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink], 
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  credenciales = {
    email: '',
    password: ''
  };
  errorMsg = '';

  constructor(private authService: AuthService, private router: Router) {}

  onLogin() {
    this.authService.login(this.credenciales).subscribe({
      next: (res) => {
        console.log('Login exitoso:', res);
        this.router.navigate(['/chat']);
      },
      error: (err) => {
        this.errorMsg = 'Correo o contraseña incorrectos';
      }
    });
  }
}