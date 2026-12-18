import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService, ManagedSubject, ManagedUser } from '../../core/services/admin.service';

@Component({selector:'app-admin',imports:[ReactiveFormsModule,DatePipe],templateUrl:'./admin.html',styleUrl:'./admin.scss'})
export class AdminPage {
  private readonly fb=inject(FormBuilder);protected readonly admin=inject(AdminService);protected readonly tab=signal<'users'|'subjects'|'logs'>('users');protected readonly editingUser=signal<number|null>(null);protected readonly editingSubject=signal<number|null>(null);
  protected readonly userForm=this.fb.nonNullable.group({fullName:['',Validators.required],username:['',[Validators.required,Validators.pattern(/^[A-Za-z0-9._-]{3,40}$/)]],role:['subject' as 'subject'|'admin'],subjectGroupId:[0],password:['12345678',[Validators.required,Validators.minLength(8)]],isActive:[true]});
  protected readonly subjectForm=this.fb.nonNullable.group({name:['',Validators.required],color:['#7039FF',Validators.required],isActive:[true]});
  constructor(){this.admin.refresh();}
  protected editUser(item:ManagedUser){this.editingUser.set(item.id);this.userForm.reset({fullName:item.fullName,username:item.username,role:item.role,subjectGroupId:item.subjectGroupId??0,password:'12345678',isActive:item.isActive});}
  protected newUser(){this.editingUser.set(null);this.userForm.reset({fullName:'',username:'',role:'subject',subjectGroupId:0,password:'12345678',isActive:true});}
  protected saveUser(){if(this.userForm.invalid){this.userForm.markAllAsTouched();return;}const value=this.userForm.getRawValue();this.admin.saveUser(value,this.editingUser()??undefined,()=>this.newUser());}
  protected confirmReset(item: ManagedUser) {
    if (window.confirm(`รีเซ็ตรหัสผ่านของ “${item.fullName}” (${item.username}) เป็นรหัสเริ่มต้น?`)) {
      this.admin.resetPassword(item.id);
    }
  }
  protected toggleUser(item: ManagedUser) {
    const action = item.isActive ? 'ปิดใช้งาน' : 'เปิดใช้งาน';
    if (window.confirm(`${action}บัญชี “${item.fullName}” (${item.username})?`)) {
      this.admin.saveUser({...item, isActive: !item.isActive}, item.id);
    }
  }
  protected editSubject(item:ManagedSubject){this.editingSubject.set(item.id);this.subjectForm.reset(item);}
  protected newSubject(){this.editingSubject.set(null);this.subjectForm.reset({name:'',color:'#7039FF',isActive:true});}
  protected saveSubject(){if(this.subjectForm.invalid){this.subjectForm.markAllAsTouched();return;}this.admin.saveSubject(this.subjectForm.getRawValue(),this.editingSubject()??undefined,()=>this.newSubject());}
  protected toggleSubject(item: ManagedSubject) {
    const action = item.isActive ? 'ปิดใช้งาน' : 'เปิดใช้งาน';
    if (window.confirm(`${action}กลุ่มสาระ “${item.name}”?`)) {
      this.admin.saveSubject({...item, isActive: !item.isActive}, item.id);
    }
  }
  protected confirmDelete(item: ManagedSubject) {
    if (window.confirm(`ลบกลุ่มสาระ “${item.name}” ออกจากระบบ?`)) {
      this.admin.deleteSubject(item.id);
    }
  }
}
