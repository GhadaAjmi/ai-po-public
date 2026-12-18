import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const authGuard: CanActivateFn = () => {

    const router = inject(Router);

    const token = localStorage.getItem('access');

    if (token) {

        return true;

    }

    router.navigate(['/']);

    return false;

};