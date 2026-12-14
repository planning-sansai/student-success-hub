import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import { map } from 'rxjs';

export const savedSessionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.checkSavedSession().pipe(map(result => result === 'expired'
    ? router.createUrlTree(['/login'], { queryParams: { reason: 'session-expired' } })
    : true));
};

export const authGuard:CanActivateFn=()=>{
  const auth=inject(AuthService);const router=inject(Router);
  return auth.isAuthenticated()?true:router.createUrlTree(['/login']);
};

export const adminGuard:CanActivateFn=()=>{
  const auth=inject(AuthService);const router=inject(Router);
  if(!auth.isAuthenticated())return router.createUrlTree(['/login']);
  return auth.isAdmin()?true:router.createUrlTree(['/summary']);
};
