import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-add-member',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './add-member.component.html',
  styleUrl: './add-member.component.css'
})
export class AddMemberComponent {

  form: FormGroup;
  loading = false;
  errorMessage = '';
  successMessage = '';

  roles = [
    { value: 'PO', label: 'Product Owner' },
    { value: 'SM', label: 'Scrum Master' },
    { value: 'DEV', label: 'Developer' }
  ];

  constructor(private fb: FormBuilder, private authService: AuthService) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      first_name: ['', [Validators.required]],
      last_name: ['', [Validators.required]],
      role: ['DEV', [Validators.required]]
    });
  }

  submit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Veuillez remplir tous les champs correctement.';
      return;
    }

    this.loading = true;
    const email = this.form.value.email;

    this.authService.addMember(this.form.value).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage =
          `Membre ajouté ! Un email a été envoyé à ${email} pour qu'il/elle définisse son mot de passe.`;
        this.form.reset({ role: 'DEV' });
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage =
          err?.error?.email?.[0] ||
          err?.error?.role?.[0] ||
          err?.error?.detail ||
          "Impossible d'ajouter ce membre.";
      }
    });
  }

  isInvalid(controlName: string): boolean {
    const control = this.form.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }
}
