import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, defer, finalize, map, of } from 'rxjs';
import { Achievement, Competition, SubjectGroup } from '../models/competition.model';
import { AuthService } from './auth.service';
import { API_BASE } from '../api.config';
const SUBJECT_FALLBACK: SubjectGroup[] = [
  { id:1,name:'กลุ่มส่งเสริมการศึกษา',color:'#7039FF' },{ id:2,name:'กลุ่มสาระการเรียนรู้ภาษาไทย',color:'#4EB0FF' },
  { id:3,name:'กลุ่มสาระการเรียนรู้คณิตศาสตร์',color:'#4EB0FF' },{ id:4,name:'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา',color:'#7039FF' },
  { id:5,name:'กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม',color:'#4EB0FF' },{ id:6,name:'กลุ่มสาระการเรียนรู้การงานอาชีพ',color:'#AFC3FF' },
  { id:7,name:'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี',color:'#7039FF' },{ id:8,name:'กลุ่มสาระการเรียนรู้ศิลปะ',color:'#4EB0FF' },
  { id:9,name:'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ',color:'#AFC3FF' },
];

interface BootstrapData { subjects:SubjectGroup[]; competitions:Competition[]; achievements:Achievement[]; }
interface MutationResponse { message:string; data:BootstrapData; id?:number; }

@Injectable({ providedIn: 'root' })
export class CompetitionService {
  private readonly http=inject(HttpClient);
  private readonly auth=inject(AuthService);
  readonly subjects=signal<SubjectGroup[]>(SUBJECT_FALLBACK);
  readonly competitions=signal<Competition[]>([]);
  readonly achievements=signal<Achievement[]>([]);
  readonly loading=signal(true);
  readonly saving=signal(false);
  readonly mutationError=signal('');
  readonly apiError=signal('');
  readonly upcoming=computed(()=>this.competitions().filter(item=>item.status==='upcoming'));

  constructor(){this.refresh();}

  refresh(){
    this.loading.set(true);this.apiError.set('');
    const options=this.auth.isAuthenticated()?{headers:this.auth.headers()}:{};
    this.http.get<BootstrapData>(`${API_BASE}/bootstrap`,options).subscribe({next:data=>{this.apply(data);this.loading.set(false);},error:error=>{this.loading.set(false);this.handleError(error);}});
  }

  addCompetition(data:Omit<Competition,'id'>){return this.mutate(this.http.post<MutationResponse>(`${API_BASE}/competitions`,data,{headers:this.auth.headers()}));}
  updateCompetition(id:number,changes:Partial<Omit<Competition,'id'|'ownerId'>>){
    const current=this.competitions().find(item=>item.id===id);if(!current)return of(false);
    return this.mutate(this.http.put<MutationResponse>(`${API_BASE}/competitions/${id}`,{...current,...changes},{headers:this.auth.headers()}));
  }
  deleteCompetition(id:number){return this.mutate(this.http.delete<MutationResponse>(`${API_BASE}/competitions/${id}`,{headers:this.auth.headers()}));}
  addAchievement(data:Omit<Achievement,'id'|'recordedAt'|'attachments'>,files:File[]=[]){
    const body=new FormData();body.append('payload',JSON.stringify(data));files.forEach(file=>body.append('files[]',file,file.name));
    return this.mutate(this.http.post<MutationResponse>(`${API_BASE}/achievements`,body,{headers:this.auth.headers()}));
  }
  subjectById(id:number){return this.subjects().find(subject=>subject.id===id);}
  canManage(ownerId:number){return this.auth.canManage(ownerId);}
  clear(){this.competitions.set([]);this.achievements.set([]);this.apiError.set('');}

  private mutate(request: Observable<MutationResponse>): Observable<boolean> {
    return defer(() => {
      if (this.saving()) return of(false);
      this.saving.set(true);
      this.mutationError.set('');
      return request.pipe(
        map(result => { this.apply(result.data); return true; }),
        catchError((error: HttpErrorResponse) => {
          this.mutationError.set(error.error?.message || 'บันทึกการเปลี่ยนแปลงไม่ได้ กรุณาลองอีกครั้ง');
          return of(false);
        }),
        finalize(() => this.saving.set(false)),
      );
    });
  }
  private apply(data:BootstrapData){this.subjects.set(data.subjects?.length?data.subjects:SUBJECT_FALLBACK);this.competitions.set(data.competitions??[]);this.achievements.set(data.achievements??[]);this.apiError.set('');}
  private handleError(error:HttpErrorResponse){const apiMessage=typeof error.error?.message==='string'?error.error.message:'';this.apiError.set(apiMessage||'ติดต่อ PHP API ไม่ได้ กรุณาเปิด Apache และ MySQL ใน XAMPP');}
}
