import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Achievement, Competition, CompetitionStatus, SubjectGroup } from '../../core/models/competition.model';
import { CompetitionService } from '../../core/services/competition.service';

interface SummaryRow { competition: Competition; achievement?: Achievement; }
interface SubjectSummary { subject: SubjectGroup; rows: SummaryRow[]; awardCount: number; requestedBudget: number; actualBudget: number; }

@Component({ selector: 'app-summary', imports: [DatePipe, DecimalPipe, RouterLink], templateUrl: './summary.html', styleUrl: './summary.scss' })
export class SummaryPage {
  protected readonly data = inject(CompetitionService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly search = signal(this.params.get('q') ?? '');
  protected readonly subjectFilter = signal(Number(this.params.get('subject')) || null);
  protected readonly statusFilter = signal<CompetitionStatus|'all'>(this.initialStatus());
  protected readonly yearFilter = signal(Number(this.params.get('year')) || null);
  protected readonly dateFrom = signal(this.params.get('start') ?? '');
  protected readonly dateTo = signal(this.params.get('end') ?? '');
  protected readonly showFilters = signal(this.activeInitialFilters());
  protected readonly detailParams = computed(() => ({
    from: 'summary', q: this.search() || null, subject: this.subjectFilter(),
    status: this.statusFilter() === 'all' ? null : this.statusFilter(), year: this.yearFilter(),
    start: this.dateFrom() || null, end: this.dateTo() || null,
  }));
  private initialStatus(): CompetitionStatus | 'all' {
    const status = this.params.get('status');
    return status === 'upcoming' || status === 'completed' || status === 'cancelled' ? status : 'all';
  }
  private activeInitialFilters() {
    return !!(this.subjectFilter() || this.yearFilter() || this.statusFilter() !== 'all' || this.dateFrom() || this.dateTo());
  }
  protected readonly academicYears = computed(() => [...new Set(this.data.competitions().map(item => Number(item.startDate.slice(0,4)) + 543))].sort((a,b)=>b-a));
  protected readonly activeFilterCount = computed(() => [this.search().trim(),this.subjectFilter(),this.statusFilter()!=='all',this.yearFilter(),this.dateFrom(),this.dateTo()].filter(Boolean).length);
  protected readonly filteredCompetitions = computed(() => {
    const query=this.search().trim().toLocaleLowerCase('th');
    return this.data.competitions().filter(item => {
      const haystack=[item.title,item.category,item.competitionLevel,item.venue,item.teacherInCharge].join(' ').toLocaleLowerCase('th');
      return (!query||haystack.includes(query))
        && (this.subjectFilter()===null||item.subjectGroupId===this.subjectFilter())
        && (this.statusFilter()==='all'||item.status===this.statusFilter())
        && (this.yearFilter()===null||Number(item.startDate.slice(0,4))+543===this.yearFilter())
        && (!this.dateFrom()||item.endDate>=this.dateFrom())
        && (!this.dateTo()||item.startDate<=this.dateTo());
    }).sort((a,b)=>a.startDate.localeCompare(b.startDate));
  });
  protected readonly groups = computed<SubjectSummary[]>(() => this.data.subjects().map(subject => {
    const rows=this.filteredCompetitions().filter(competition=>competition.subjectGroupId===subject.id).map(competition=>({competition,achievement:this.data.achievements().find(item=>item.competitionId===competition.id)}));
    const achievements=rows.flatMap(row=>row.achievement?[row.achievement]:[]);
    return {subject,rows,awardCount:achievements.filter(item=>item.resultType==='award').length,requestedBudget:achievements.reduce((sum,item)=>sum+(item.requestedBudget??0),0),actualBudget:achievements.reduce((sum,item)=>sum+(item.actualBudget??0),0)};
  }).filter(group=>group.rows.length>0));
  protected readonly totals = computed(() => this.groups().reduce((total,group)=>({competitions:total.competitions+group.rows.length,subjects:total.subjects+1,awards:total.awards+group.awardCount,requestedBudget:total.requestedBudget+group.requestedBudget,actualBudget:total.actualBudget+group.actualBudget}),{competitions:0,subjects:0,awards:0,requestedBudget:0,actualBudget:0}));

  protected resultLabel(row:SummaryRow){if(row.competition.status==='cancelled')return 'ยกเลิกการแข่งขัน';if(!row.achievement)return row.competition.status==='upcoming'?'รอการแข่งขัน':'ยังไม่บันทึกผล';if(row.achievement.resultType==='participated')return 'เข้าร่วมการแข่งขัน';return [row.achievement.awardName,row.achievement.rank].filter(Boolean).join(' · ')||'ได้รับรางวัล';}
  protected resetFilters(){this.search.set('');this.subjectFilter.set(null);this.statusFilter.set('all');this.yearFilter.set(null);this.dateFrom.set('');this.dateTo.set('');}
  protected savePdf(){window.print();}
  protected downloadExcel(){
    const esc=(value:unknown)=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const rows=this.groups().flatMap(group=>group.rows.map(row=>`<tr><td>${esc(group.subject.name)}</td><td>${esc(row.competition.title)}</td><td>${esc(row.competition.competitionLevel)}</td><td>${esc(row.competition.startDate)}</td><td>${esc(row.competition.endDate)}</td><td>${esc(row.competition.venue)}</td><td>${esc(row.competition.teacherInCharge)}</td><td>${esc(this.resultLabel(row))}</td><td>${row.achievement?.requestedBudget??0}</td><td>${row.achievement?.actualBudget??0}</td></tr>`)).join('');
    const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Tahoma}table{border-collapse:collapse}th,td{border:1px solid #999;padding:8px}th{background:#e4d5ff}</style></head><body><h2>สรุปภาพรวมการแข่งขันและผลงานนักเรียน</h2><p>โรงเรียนสันทรายวิทยาคม · ส่งออกวันที่ ${new Intl.DateTimeFormat('th-TH',{dateStyle:'long'}).format(new Date())}</p><table><thead><tr><th>กลุ่มสาระ</th><th>รายการแข่งขัน</th><th>ระดับ</th><th>วันเริ่ม</th><th>วันสิ้นสุด</th><th>สถานที่</th><th>ครูผู้ควบคุม</th><th>ผลการแข่งขัน</th><th>งบที่ขอ</th><th>ใช้จริง</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
    const url=URL.createObjectURL(new Blob(['\ufeff',html],{type:'application/vnd.ms-excel;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=`student-success-summary-${new Date().toISOString().slice(0,10)}.xls`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
}
