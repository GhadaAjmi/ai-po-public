import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';

import { LoginRequest, RegisterRequest } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  standalone: false
})
export class LoginComponent {

  currentTab: 'login' | 'signup' = 'login';

  loginLoading = false;
  signupLoading = false;
  loginError: string | null = null;
  signupError: string | null = null;
  signupSuccessMessage: string | null = null;

  showResendVerification = false;
  resendLoading = false;
  resendMessage: string | null = null;

  loginForm: FormGroup;
  signupForm: FormGroup;

  constructor(
    private authService: AuthService,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });

    // L'inscription publique ne sert plus qu'à fonder une nouvelle
    // organisation (rôle Administrator, imposé côté backend) -- les
    // autres membres sont ajoutés par leur admin (voir /add-member),
    // qui reçoivent un lien d'activation par email plutôt que de
    // s'inscrire eux-mêmes. Pas de champ "role" ni "username" ici :
    // le backend ne les accepte plus sur cet endpoint.
    this.signupForm = this.fb.group({
      first_name: ['', [Validators.required]],
      last_name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm_password: ['', [Validators.required]],
      organization_name: ['', [Validators.required]]
    }, { validators: this.passwordsMatchValidator });
  }

  private passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirm = group.get('confirm_password')?.value;

    return password === confirm ? null : { passwordsMismatch: true };
  }

  swTab(tab: 'login' | 'signup'): void {
    this.currentTab = tab;
    this.loginError = null;
    this.signupError = null;
    this.showResendVerification = false;
    this.resendMessage = null;
  }

  doLogin(): void {
    this.loginError = null;
    this.showResendVerification = false;
    this.resendMessage = null;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.loginError = 'Adresse e-mail ou mot de passe invalide.';
      return;
    }

    const data: LoginRequest = this.loginForm.value;
    this.loginLoading = true;

    this.authService.login(data).subscribe({
      next: (response) => {

        this.loginLoading = false;

        localStorage.setItem('access', response.access);
        localStorage.setItem('refresh', response.refresh);

        if (response.user) {
          localStorage.setItem('user', JSON.stringify(response.user));
        }
if (response.organization_name) {
  localStorage.setItem('organization_name', response.organization_name);
}
        this.closeLoginOffcanvas();

        // L'admin gere l'organisation/les utilisateurs, pas les projets --
        // l'atterrir sur le dashboard projet n'aurait aucun sens pour lui.
        if (response.user?.role === 'ADMIN') {
          this.router.navigate(['/admin-console']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {

        this.loginLoading = false;
        this.loginError =
          err?.error?.detail ||
          err?.error?.non_field_errors?.[0] ||
          'Adresse e-mail ou mot de passe invalide.';

        // Le backend renvoie ce message précis quand le compte existe,
        // le mot de passe est correct, mais l'email n'est pas encore
        // vérifié -- on propose alors de renvoyer l'email plutôt que de
        // laisser l'utilisateur bloqué sans recours.
        this.showResendVerification = !!this.loginError?.includes('pas encore activé');
      }
    });
  }

  resendVerificationEmail(): void {
    const email = this.loginForm.get('email')?.value;
    if (!email) return;

    this.resendLoading = true;
    this.resendMessage = null;

    this.authService.resendVerification(email).subscribe({
      next: (res) => {
        this.resendLoading = false;
        this.resendMessage = res.detail;
      },
      error: () => {
        this.resendLoading = false;
        this.resendMessage = "Impossible d'envoyer l'email pour le moment.";
      }
    });
  }

  doSignup(): void {

  this.signupError = null;
  this.signupSuccessMessage = null;

  if (this.signupForm.invalid) {

    this.signupForm.markAllAsTouched();

    this.signupError =
      this.signupForm.errors?.['passwordsMismatch']
        ? 'Les mots de passe ne correspondent pas.'
        : 'Veuillez remplir tous les champs correctement.';

    return;

  }

  const formValue = this.signupForm.getRawValue();

  const user: RegisterRequest = {

    email: formValue.email,

    first_name: formValue.first_name,

    last_name: formValue.last_name,

    password: formValue.password,

    confirm_password: formValue.confirm_password,

    organization_name: formValue.organization_name

  };


  this.signupLoading = true;

  this.authService.register(user).subscribe({

    next: () => {

      this.signupLoading = false;

      this.signupError = null;

      const emailSent = formValue.email;

      this.swTab('login');

      this.signupSuccessMessage =
        `Compte créé ! Un email de confirmation a été envoyé à ${emailSent}. ` +
        `Cliquez sur le lien qu'il contient pour activer votre compte avant de vous connecter.`;

      this.signupForm.reset({

        first_name: '',

        last_name: '',

        email: '',

        password: '',

        confirm_password: '',

        organization_name: ''

      });

    },

    error: (err) => {

      this.signupLoading = false;

      console.error(
        'Erreur inscription :',
        err.error
      );

      this.signupError =

        err?.error?.detail ||

        err?.error?.email?.[0] ||

        err?.error?.username?.[0] ||

        err?.error?.first_name?.[0] ||

        err?.error?.last_name?.[0] ||

        err?.error?.password?.[0] ||

        err?.error?.confirm_password?.[0] ||

        err?.error?.organization_name?.[0] ||

        err?.error?.role?.[0] ||

        err?.error?.non_field_errors?.[0] ||

        'Une erreur est survenue lors de la création du compte.';

    }

  });

}

  private closeLoginOffcanvas(): void {
    const el = document.getElementById('lofc');
    if (!el) {
      return;
    }

    const bs = (window as any).bootstrap;
    const instance = bs?.Offcanvas?.getInstance(el) || bs?.Offcanvas?.getOrCreateInstance(el);

    if (instance) {
      instance.hide();
      return;
    }

    // Fallback if the Bootstrap instance can't be found: undo what it locks manually.
    el.classList.remove('show');
    document.querySelector('.offcanvas-backdrop')?.remove();
    document.body.classList.remove('offcanvas-backdrop');
    document.body.style.removeProperty('overflow');
    document.body.style.removeProperty('padding-right');
  }

  isInvalid(form: FormGroup, controlName: string): boolean {
    const control = form.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }
}