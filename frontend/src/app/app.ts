import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CompetitionService } from './core/services/competition.service';
import { AuthService } from './core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly data=inject(CompetitionService);
  protected readonly auth=inject(AuthService);
  protected readonly router=inject(Router);
  protected menuOpen = false;

  protected readonly navigation = [
    { path: '/competitions/new', label: 'ข้อมูลการแข่งขัน', hint: 'ข้อมูลและผลงานความสำเร็จ', icon: 'spark' },
    { path: '/schedule', label: 'กำหนดการแข่งขัน', hint: 'ปฏิทินทุกกลุ่มสาระ', icon: 'calendar' },
    { path: '/summary', label: 'สรุปภาพรวม', hint: 'รายการ รางวัล และงบประมาณ', icon: 'summary' },
    { path: '/admin', label: 'จัดการระบบ', hint: 'บัญชี กลุ่มสาระ และประวัติ', icon: 'admin', adminOnly:true },
  ];
  protected isPublicView(){return !this.auth.isAuthenticated()&&(this.router.url.startsWith('/schedule')||this.router.url.startsWith('/summary')||/^\/competitions\/\d+$/.test(this.router.url));}
  protected logout(){this.auth.logout().subscribe(()=>{this.data.clear();void this.router.navigateByUrl('/login');});}
}
