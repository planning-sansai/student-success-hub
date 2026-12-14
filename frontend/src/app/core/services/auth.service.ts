import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { AuthUser } from '../models/competition.model';
import { API_BASE } from '../api.config';
import { VERIFYING_SESSION } from '../session-verification.context';
const TOKEN_KEY='student_success_token';
const USER_KEY='student_success_user';

interface LoginResponse { token:string; user:AuthUser; }

@Injectable({providedIn:'root'})
export class AuthService {
  private readonly http=inject(HttpClient);
  readonly token=signal(localStorage.getItem(TOKEN_KEY)??'');
  readonly user=signal<AuthUser|null>(this.readUser());
  readonly isAuthenticated=computed(()=>!!this.token()&&!!this.user());
  readonly isAdmin=computed(()=>this.user()?.role==='admin');

  login(username:string,password:string):Observable<AuthUser>{
    return this.http.post<LoginResponse>(`${API_BASE}/login`,{username,password}).pipe(tap(result=>{
      localStorage.setItem(TOKEN_KEY,result.token);localStorage.setItem(USER_KEY,JSON.stringify(result.user));
      this.token.set(result.token);this.user.set(result.user);
    }),map(result=>result.user));
  }
  changePassword(currentPassword:string,newPassword:string):Observable<AuthUser>{
    return this.http.post<{user:AuthUser}>(`${API_BASE}/change-password`,{currentPassword,newPassword},{headers:this.headers()}).pipe(tap(result=>{this.user.set(result.user);localStorage.setItem(USER_KEY,JSON.stringify(result.user));}),map(result=>result.user));
  }
  logout():Observable<void>{
    const request=this.token()?this.http.post<void>(`${API_BASE}/logout`,{}, {headers:this.headers()}):of(undefined);
    return request.pipe(catchError(()=>of(undefined)),tap(()=>this.clear()));
  }
  checkSavedSession(): Observable<'continue' | 'expired'> {
    if (!this.token()) return of('continue');
    const headers = this.headers();

    return this.http.get<{ user: AuthUser }>(`${API_BASE}/me`, {
      headers,
      context: new HttpContext().set(VERIFYING_SESSION, true),
      timeout: 5000,
    }).pipe(
      tap(({ user }) => {
        if (headers.Authorization === this.headers().Authorization) {
          localStorage.setItem(USER_KEY, JSON.stringify(user));
          this.user.set(user);
        }
      }),
      map(() => 'continue' as const),
      catchError((error: unknown) => {
        const expired = error instanceof HttpErrorResponse && error.status === 401 &&
          this.expireSession(headers.Authorization);
        return of(expired ? 'expired' as const : 'continue' as const);
      }),
    );
  }
  headers(){return {'Authorization':`Bearer ${this.token()}`};}
  expireSession(authorization: string): boolean {
    // A delayed response from an old session must not sign out a newly signed-in user.
    if (!this.token() || authorization !== this.headers().Authorization) return false;
    this.clear();
    return true;
  }
  canManage(ownerId:number){const current=this.user();return !!current&&(current.role==='admin'||current.id===ownerId);}
  private clear(){localStorage.removeItem(TOKEN_KEY);localStorage.removeItem(USER_KEY);this.token.set('');this.user.set(null);}
  private readUser():AuthUser|null{try{const user=JSON.parse(localStorage.getItem(USER_KEY)??'null') as AuthUser|null;if(user&&user.mustChangePassword===undefined)user.mustChangePassword=false;return user;}catch{return null;}}
  errorMessage(error:unknown){const api=error as HttpErrorResponse;return typeof api.error?.message==='string'?api.error.message:'เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบชื่อผู้ใช้และรหัสผ่าน';}
}
