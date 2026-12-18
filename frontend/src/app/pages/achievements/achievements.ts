import { Component, ElementRef, Input, OnDestroy, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CompetitionService } from '../../core/services/competition.service';
import { RouterLink } from '@angular/router';

@Component({selector:'app-achievements',imports:[ReactiveFormsModule,DatePipe,DecimalPipe,RouterLink],templateUrl:'./achievements.html',styleUrl:'./achievements.scss'})
export class AchievementPage implements OnDestroy {
  @Input() embedded=false;
  private readonly fb=inject(FormBuilder); protected readonly data=inject(CompetitionService); protected submitted=false; protected readonly saved=signal(false);
  protected readonly pendingFiles=signal<{file:File;url:string;isImage:boolean}[]>([]);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  protected readonly form=this.fb.nonNullable.group({competitionId:[0,Validators.min(1)],resultType:['participated' as 'participated'|'award',Validators.required],awardName:[''],rank:[''],requestedBudget:[0],actualBudget:[0],suggestions:['']});
  protected readonly records=computed(()=>this.data.achievements().map(result=>({result,competition:this.data.competitions().find(item=>item.id===result.competitionId)})));
  protected readonly manageableCompetitions=computed(()=>this.data.competitions().filter(item=>this.data.canManage(item.ownerId)));
  protected selectFiles(event:Event){const input=event.target as HTMLInputElement;const additions=Array.from(input.files??[]).slice(0,10-this.pendingFiles().length).map(file=>({file,url:URL.createObjectURL(file),isImage:file.type.startsWith('image/')}));this.pendingFiles.update(items=>[...items,...additions]);input.value='';}
  protected removeFile(index:number){const item=this.pendingFiles()[index];if(item)URL.revokeObjectURL(item.url);this.pendingFiles.update(items=>items.filter((_,i)=>i!==index));}
  protected submit() {
    if (this.data.saving()) return;
    this.submitted = true;
    this.saved.set(false);
    this.data.mutationError.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.host.nativeElement.querySelector<HTMLElement>('[formcontrolname].ng-invalid')?.focus();
      return;
    }
    const value = this.form.getRawValue();
    this.data.addAchievement({
      ...value,
      awardName: value.resultType === 'award' ? value.awardName : undefined,
      rank: value.resultType === 'award' ? value.rank : undefined,
    }, this.pendingFiles().map(item => item.file)).subscribe(saved => {
      if (!saved) return;
      this.clearFiles();
      this.form.reset();
      this.submitted = false;
      this.saved.set(true);
    });
  }
  ngOnDestroy() { this.clearFiles(); }
  private clearFiles() {
    this.pendingFiles().forEach(item => URL.revokeObjectURL(item.url));
    this.pendingFiles.set([]);
  }
}
