import { Routes } from '@angular/router';
import { CompetitionFormPage } from './pages/competition-form/competition-form';
import { SchedulePage } from './pages/schedule/schedule';
import { SummaryPage } from './pages/summary/summary';
import { CompetitionDetailPage } from './pages/competition-detail/competition-detail';
import { LoginPage } from './pages/login/login';
import { adminGuard, authGuard, savedSessionGuard } from './core/auth.guard';
import { AdminPage } from './pages/admin/admin';
import { ChangePasswordPage } from './pages/change-password/change-password';
export const routes:Routes=[{path:'',canActivate:[savedSessionGuard],children:[
  {path:'login',component:LoginPage,title:'เข้าสู่ระบบ | Student Success Hub'},
  {path:'change-password',component:ChangePasswordPage,canActivate:[authGuard],title:'เปลี่ยนรหัสผ่าน | Student Success Hub'},
  {path:'admin',component:AdminPage,canActivate:[adminGuard],title:'จัดการระบบ | Student Success Hub'},
  {path:'competitions/new',component:CompetitionFormPage,canActivate:[authGuard],title:'บันทึกการแข่งขัน | Student Success Hub'},
  {path:'competitions/:id',component:CompetitionDetailPage,title:'รายละเอียดการแข่งขัน | Student Success Hub'},
  {path:'schedule',component:SchedulePage,title:'กำหนดการแข่งขัน | Student Success Hub'},
  {path:'summary',component:SummaryPage,title:'สรุปภาพรวม | Student Success Hub'},
  {path:'achievements',redirectTo:'competitions/new',pathMatch:'full'},
  {path:'',pathMatch:'full',redirectTo:'summary'},{path:'**',redirectTo:'summary'},
]}];
