import { Routes } from '@angular/router';
import { PanelPrincipalComponent } from './paginas/panel-principal/panel-principal.component';
import { LoginComponent } from './pages/login/login.component';
import { RegistroComponent } from './pages/registro/registro.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    { path: '', redirectTo: '/login', pathMatch: 'full' },
    { path: 'login', component: LoginComponent },
    { path: 'registro', component: RegistroComponent },
    
    // rut protegida
    { 
        path: 'chat', 
        component: PanelPrincipalComponent,
        canActivate: [authGuard]
    },
    
    { path: '**', redirectTo: '/login' }
];