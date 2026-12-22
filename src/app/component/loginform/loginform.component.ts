import { Component } from '@angular/core'; 
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthAppService, AppUser } from '../../services/auth-app.service';

interface LoginResponse {
  id: number;
  username: string;
  role: string;
}

@Component({
  selector: 'app-loginform',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './loginform.component.html',
  styleUrl: './loginform.component.css'
})
export class LoginformComponent {
  identifier = '';
  errorMessage = '';
  isLoading = false;

  constructor(
    private http: HttpClient,
    private authService: AuthAppService,
    private router: Router
  ) {}
 
  submitLogin(): void {
    const identifier = this.identifier.trim();
    this.errorMessage = '';

    if (!identifier) {
      this.errorMessage = 'Saisissez votre identifiant QR code.';
      return;
    }

    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.http.post<LoginResponse>('api/users/login', { identifier })
      .pipe(finalize(() => {
        this.isLoading = false;
      }))
      .subscribe({
      next: user => {
        if (
          user.id == null ||
          !user.username ||
          !this.isAppRole(user.role)
        ) {
          this.errorMessage = 'La réponse du serveur est invalide. Contactez l’administrateur.';
          return;
          }

        const utilisateur: AppUser = {
          id: user.id,
          username: user.username,
          role: user.role
        };

        this.authService.login(utilisateur);
        void this.router.navigate(['/scanpage']);
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse) {
          if (error.status === 401) {
            this.errorMessage = 'Identifiant non reconnu. Vérifiez le code sous votre QR code OptiBox.';
          } else if (error.status === 400) {
            this.errorMessage = 'L’identifiant saisi est invalide.';
          } else if (error.status === 0) {
            this.errorMessage = 'Impossible de joindre le serveur. Vérifiez la connexion puis réessayez.';
          } else {
            this.errorMessage = 'Une erreur serveur empêche la connexion. Réessayez plus tard.';
          }
          return;
        }

        this.errorMessage = 'Une erreur inattendue empêche la connexion.';
      }
      });
  }

  private isAppRole(role: string): role is AppUser['role'] {
    return role === 'ADMIN' ||
      role === 'MAINTENANCE' ||
      role === 'OPERATEUR';
  }
}
