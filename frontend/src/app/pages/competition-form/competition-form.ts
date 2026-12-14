import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CompetitionService } from '../../core/services/competition.service';
import { AchievementPage } from '../achievements/achievements';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector:'app-competition-form', imports:[ReactiveFormsModule,AchievementPage],
  templateUrl:'./competition-form.html', styleUrl:'./competition-form.scss',
})
export class CompetitionFormPage {
  private readonly fb=inject(FormBuilder); protected readonly data=inject(CompetitionService);
  protected readonly auth=inject(AuthService);
  protected readonly activeFolder=signal<'plan'|'result'>('plan');
  protected readonly saved=signal(false); protected submitted=false;
  protected readonly form=this.fb.nonNullable.group({
    subjectGroupId:[this.auth.user()?.subjectGroupId??1,Validators.required], title:['',Validators.required], category:['',Validators.required],
    competitionLevel:['',Validators.required], organizer:['',Validators.required], venue:['',Validators.required],
    startDate:['',Validators.required], endDate:['',Validators.required], startTime:[''], endTime:[''], teacherInCharge:['',Validators.required],
    status:['upcoming' as const],
  });
  protected reset(){this.form.reset({subjectGroupId:this.auth.user()?.subjectGroupId??1,title:'',category:'',competitionLevel:'',organizer:'',venue:'',startDate:'',endDate:'',startTime:'',endTime:'',teacherInCharge:'',status:'upcoming'});this.submitted=false;}
  protected submit(){this.submitted=true;this.saved.set(false);if(this.form.invalid){this.form.markAllAsTouched();return;}this.data.addCompetition({...this.form.getRawValue(),ownerId:this.auth.user()?.id??0});this.reset();this.saved.set(true);setTimeout(()=>this.saved.set(false),4500);}
}
