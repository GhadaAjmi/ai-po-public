import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-set-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './set-password.component.html',
  styleUrl: './set-password.component.css'
})
export class SetPasswordComponent implements OnInit {

  status: 'form' | 'success' | 'invalid' = 'form';
  errorMessage = '';
  loading = false;

  private uidb64 = '';
  private token = '';

  form: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm_password: ['', [Validators.required]]
    }, { validators: this.passwordsMatchValidator });
  }

  ngOnInit(): void {
    this.uidb64 = this.route.snapshot.paramMap.get('uidb64') || '';
    this.token = this.route.snapshot.paramMap.get('token') || '';

    if (!this.uidb64 || !this.token) {
      this.status = 'invalid';
      this.errorMessage = 'Lien invalide.';
    }
  }

  private passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirm = group.get('confirm_password')?.value;
    return password === confirm ? null : { passwordsMismatch: true };
  }

  submit(): void {
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = this.form.errors?.['passwordsMismatch']
        ? 'Les mots de passe ne correspondent pas.'
        : 'Le mot de passe doit contenir au moins 8 caractères.';
      return;
    }

    this.loading = true;
    const { password, confirm_password } = this.form.value;

    this.authService.setPassword(this.uidb64, this.token, password, confirm_password).subscribe({
      next: () => {
        this.loading = false;
        this.status = 'success';
      },
      error: (err) => {
        this.loading = false;
        this.status = 'invalid';
        this.errorMessage = err?.error?.detail || "Impossible de définir le mot de passe.";
      }
    });
  }

  goToLogin(): void {
    this.router.navigate(['/']);
  }
}
