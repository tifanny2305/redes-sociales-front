import { Routes } from '@angular/router';
import { PanelPrincipalComponent } from './paginas/panel-principal/panel-principal.component'; // Ajusta tu ruta
import { LoginComponent } from './pages/login/login.component'; // Ajusta tu ruta
import { RegistroComponent } from './pages/registro/registro.component'; // Ajusta tu ruta
import { authGuard } from './guards/auth.guard'; // <--- IMPORTAR

export const routes: Routes = [
    { path: '', redirectTo: '/login', pathMatch: 'full' },
    { path: 'login', component: LoginComponent },
    { path: 'registro', component: RegistroComponent },
    
    // RUTA PROTEGIDA
    { 
        path: 'chat', 
        component: PanelPrincipalComponent,
        canActivate: [authGuard] // <--- ¡AQUÍ ESTÁ LA MAGIA!
    },
    
    { path: '**', redirectTo: '/login' }
];