import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CompetitionService } from '../../core/services/competition.service';

@Component({selector:'app-login',imports:[ReactiveFormsModule],templateUrl:'./login.html',styleUrl:'./login.scss'})
export class LoginPage {
  private readonly fb=inject(FormBuilder);private readonly router=inject(Router);
  protected readonly auth=inject(AuthService);private readonly data=inject(CompetitionService);
  protected readonly loading=signal(false);
  protected readonly error=signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('reason') === 'session-expired'
      ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง'
      : ''
  );
  protected showPassword=false;
  protected readonly form=this.fb.nonNullable.group({username:['',Validators.required],password:['',Validators.required]});
  protected submit(){if(this.form.invalid){this.form.markAllAsTouched();return;}this.loading.set(true);this.error.set('');const value=this.form.getRawValue();this.auth.login(value.username.trim(),value.password).subscribe({next:()=>{this.loading.set(false);this.data.refresh();void this.router.navigateByUrl('/competitions/new');},error:error=>{this.loading.set(false);this.error.set(this.auth.errorMessage(error));}});}
}
