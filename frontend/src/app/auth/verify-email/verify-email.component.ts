import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.css'
})
export class VerifyEmailComponent implements OnInit {

  status: 'loading' | 'success' | 'error' = 'loading';
  message = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const uidb64 = this.route.snapshot.paramMap.get('uidb64');
    const token = this.route.snapshot.paramMap.get('token');

    if (!uidb64 || !token) {
      this.status = 'error';
      this.message = 'Lien de vérification incomplet.';
      return;
    }

    this.authService.verifyEmail(uidb64, token).subscribe({
      next: (res) => {
        this.status = 'success';
        this.message = res.detail;
      },
      error: (err) => {
        this.status = 'error';
        this.message = err?.error?.detail || 'Impossible de vérifier ce compte.';
      }
    });
  }

  goToLogin(): void {
    this.router.navigate(['/']);
  }
}
