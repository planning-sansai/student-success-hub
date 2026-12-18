import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { API_BASE } from '../api.config';
export interface ManagedUser {id:number;subjectGroupId:number|null;fullName:string;username:string;role:'subject'|'admin';subjectGroupName?:string;isActive:boolean;mustChangePassword:boolean;}
export interface ManagedSubject {id:number;name:string;color:string;isActive:boolean;}
export interface AuditLog {id:number;actor:string;action:string;entityType:string;description:string;createdAt:string;}
interface AdminData {users:ManagedUser[];subjects:ManagedSubject[];logs:AuditLog[];}
interface AdminResponse {message:string;data:AdminData;}

@Injectable({providedIn:'root'})
export class AdminService {
  private readonly http=inject(HttpClient);private readonly auth=inject(AuthService);
  readonly users=signal<ManagedUser[]>([]);readonly subjects=signal<ManagedSubject[]>([]);readonly logs=signal<AuditLog[]>([]);readonly loading=signal(false);readonly message=signal('');readonly error=signal('');
  refresh(){this.loading.set(true);this.http.get<AdminData>(`${API_BASE}/admin/settings`,{headers:this.auth.headers()}).subscribe({next:data=>{this.apply(data);this.loading.set(false);},error:e=>this.fail(e)});}
  saveUser(payload:Partial<ManagedUser>&{password?:string},id?:number,onSaved?:()=>void){const req=id?this.http.put<AdminResponse>(`${API_BASE}/admin/users/${id}`,payload,{headers:this.auth.headers()}):this.http.post<AdminResponse>(`${API_BASE}/admin/users`,payload,{headers:this.auth.headers()});this.send(req,onSaved);}
  resetPassword(id:number,password='12345678'){this.send(this.http.post<AdminResponse>(`${API_BASE}/admin/users/${id}/reset-password`,{password},{headers:this.auth.headers()}));}
  saveSubject(payload:Partial<ManagedSubject>,id?:number,onSaved?:()=>void){const req=id?this.http.put<AdminResponse>(`${API_BASE}/admin/subjects/${id}`,payload,{headers:this.auth.headers()}):this.http.post<AdminResponse>(`${API_BASE}/admin/subjects`,payload,{headers:this.auth.headers()});this.send(req,onSaved);}
  deleteSubject(id:number){this.send(this.http.delete<AdminResponse>(`${API_BASE}/admin/subjects/${id}`,{headers:this.auth.headers()}));}
  private send(request: import('rxjs').Observable<AdminResponse>, onSaved?: () => void) {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.message.set('');
    request.subscribe({
      next: result => {
        this.apply(result.data);
        this.message.set(result.message);
        this.loading.set(false);
        onSaved?.();
      },
      error: error => this.fail(error),
    });
  }
  private apply(data:AdminData){this.users.set(data.users);this.subjects.set(data.subjects);this.logs.set(data.logs);this.error.set('');}
  private fail(e:HttpErrorResponse){this.loading.set(false);this.error.set(typeof e.error?.message==='string'?e.error.message:'เกิดข้อผิดพลาด กรุณาลองใหม่');}
}
