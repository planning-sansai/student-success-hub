import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CompetitionStatus } from '../../core/models/competition.model';
import { CompetitionService } from '../../core/services/competition.service';

@Component({
  selector: 'app-competition-detail',
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './competition-detail.html',
  styleUrl: './competition-detail.scss',
})
export class CompetitionDetailPage {
  protected readonly data = inject(CompetitionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly competitionId = Number(this.route.snapshot.paramMap.get('id'));
  private readonly source = this.route.snapshot.queryParamMap.get('from');
  protected readonly backPath = this.source === 'schedule' ? '/schedule' :
    this.source === 'results' ? '/competitions/new' : '/summary';
  protected readonly backLabel = this.source === 'schedule' ? 'กลับไปกำหนดการแข่งขัน' :
    this.source === 'results' ? 'กลับไปผลการแข่งขัน' : 'กลับไปหน้าสรุปภาพรวม';
  protected readonly backParams = this.route.snapshot.queryParams;
  protected readonly editing = signal(false);
  protected readonly showDeleteConfirm = signal(false);
  protected readonly saved = signal(false);
  protected readonly competition = computed(() => this.data.competitions().find((item) => item.id === this.competitionId));
  protected readonly achievement = computed(() => this.data.achievements().find((item) => item.competitionId === this.competitionId));
  protected readonly subject = computed(() => this.data.subjectById(this.competition()?.subjectGroupId ?? 0));
  protected readonly canManage = computed(() => this.competition() ? this.data.canManage(this.competition()!.ownerId) : false);
  protected readonly imageAttachments = computed(() => this.achievement()?.attachments.filter((item) => item.type.startsWith('image/')) ?? []);
  protected readonly documentAttachments = computed(() => this.achievement()?.attachments.filter((item) => !item.type.startsWith('image/')) ?? []);

  protected readonly editForm = this.fb.nonNullable.group({
    subjectGroupId: [0, Validators.required], title: ['', Validators.required], category: ['', Validators.required],
    competitionLevel: ['', Validators.required], organizer: ['', Validators.required], venue: ['', Validators.required],
    startDate: ['', Validators.required], endDate: ['', Validators.required], startTime: [''], endTime: [''],
    teacherInCharge: ['', Validators.required], status: ['upcoming' as CompetitionStatus, Validators.required],
  });

  protected statusLabel(status: CompetitionStatus) { return status === 'completed' ? 'แข่งขันเสร็จแล้ว' : status === 'cancelled' ? 'ยกเลิกการแข่งขัน' : 'กำลังจะมาถึง'; }
  protected beginEdit() { const item=this.competition(); if(!item||!this.canManage())return; this.data.mutationError.set(''); this.editForm.reset({...item}); this.saved.set(false); this.editing.set(true); }
  protected cancelEdit() { this.editing.set(false); }
  protected saveEdit() {
    if (this.editForm.invalid) { this.editForm.markAllAsTouched(); return; }
    this.data.updateCompetition(this.competitionId, this.editForm.getRawValue()).subscribe(saved => {
      if (!saved) return;
      this.editing.set(false);
      this.saved.set(true);
    });
  }
  protected deleteCompetition() {
    this.data.deleteCompetition(this.competitionId).subscribe(deleted => {
      if (deleted) void this.router.navigate([this.backPath], { queryParams: this.backParams });
    });
  }
}
