import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Competition } from '../../core/models/competition.model';
import { CompetitionService } from '../../core/services/competition.service';
import { ActivatedRoute, RouterLink } from '@angular/router';

interface CalendarCell { date:Date|null; day:number|null; events:Competition[]; }

@Component({selector:'app-schedule',imports:[DatePipe,RouterLink],templateUrl:'./schedule.html',styleUrl:'./schedule.scss'})
export class SchedulePage {
  protected readonly data = inject(CompetitionService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly selectedSubject = signal(Number(this.params.get('subject')) || null);
  protected readonly cursor = signal(this.initialMonth());
  protected readonly detailParams = computed(() => ({
    from: 'schedule', month: this.localDate(this.cursor()).slice(0, 7), subject: this.selectedSubject(),
  }));
  protected readonly agenda = computed(() => this.cells().filter(cell => cell.events.length));
  protected readonly filtered=computed(()=>this.data.competitions().filter(item=>item.status!=='cancelled'&&(this.selectedSubject()===null||item.subjectGroupId===this.selectedSubject())).sort((a,b)=>a.startDate.localeCompare(b.startDate)));
  protected readonly monthTitle=computed(()=>new Intl.DateTimeFormat('th-TH',{month:'long',year:'numeric'}).format(this.cursor()));
  protected readonly cells=computed<CalendarCell[]>(()=>{const year=this.cursor().getFullYear(),month=this.cursor().getMonth(),first=new Date(year,month,1),last=new Date(year,month+1,0);const cells:CalendarCell[]=[];for(let i=0;i<first.getDay();i++)cells.push({date:null,day:null,events:[]});for(let day=1;day<=last.getDate();day++){const date=new Date(year,month,day);const key=this.localDate(date);cells.push({date,day,events:this.filtered().filter(item=>item.startDate<=key&&item.endDate>=key)});}while(cells.length%7)cells.push({date:null,day:null,events:[]});return cells;});
  protected readonly upcoming=computed(()=>{const today=this.localDate(new Date());return this.filtered().filter(item=>item.endDate>=today).slice(0,8);});
  protected chooseSubject(id:number|null){this.selectedSubject.set(id);}
  protected moveMonth(offset:number){const date=this.cursor();this.cursor.set(new Date(date.getFullYear(),date.getMonth()+offset,1));}
  private initialMonth() {
    const month = this.params.get('month');
    return month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? new Date(`${month}-01T00:00:00`) : new Date();
  }
  protected goToday(){this.cursor.set(new Date());}
  protected subjectCount(id:number){return this.data.competitions().filter(item=>item.subjectGroupId===id&&item.status==='upcoming').length;}
  protected isToday(date:Date|null){return !!date&&this.localDate(date)===this.localDate(new Date());}
  private localDate(date:Date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');return `${y}-${m}-${d}`;}
}
