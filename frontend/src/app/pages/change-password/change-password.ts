import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({selector:'app-change-password',imports:[ReactiveFormsModule],templateUrl:'./change-password.html',styleUrl:'./change-password.scss'})
export class ChangePasswordPage {
  private readonly fb=inject(FormBuilder);private readonly router=inject(Router);protected readonly auth=inject(AuthService);
  protected loading=false;protected readonly error=signal('');protected readonly form=this.fb.nonNullable.group({currentPassword:['',Validators.required],newPassword:['',[Validators.required,Validators.minLength(8)]],confirmPassword:['',Validators.required]});
  protected submit(){if(this.form.invalid){this.form.markAllAsTouched();return;}const v=this.form.getRawValue();if(v.newPassword!==v.confirmPassword){this.error.set('ยืนยันรหัสผ่านใหม่ไม่ตรงกัน');return;}this.loading=true;this.error.set('');this.auth.changePassword(v.currentPassword,v.newPassword).subscribe({next:()=>{this.loading=false;void this.router.navigateByUrl('/competitions/new');},error:e=>{this.loading=false;this.error.set(this.auth.errorMessage(e));}});}
}
