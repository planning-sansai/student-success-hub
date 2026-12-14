export type CompetitionStatus = 'upcoming' | 'completed' | 'cancelled';
export interface SubjectGroup { id:number; name:string; color:string; }
export interface Competition { id:number; subjectGroupId:number; title:string; category:string; competitionLevel:string; organizer:string; venue:string; startDate:string; endDate:string; startTime?:string; endTime?:string; teacherInCharge:string; status:CompetitionStatus; ownerId:number; }
export interface CompetitionAttachment { id:number; name:string; url:string; type:string; }
export interface Achievement { id:number; competitionId:number; resultType:'participated'|'award'; awardName?:string; rank?:string; requestedBudget?:number; actualBudget?:number; suggestions?:string; attachments:CompetitionAttachment[]; recordedAt:string; }
export interface AuthUser { id:number; subjectGroupId:number|null; fullName:string; username:string; role:'subject'|'admin'; subjectGroupName?:string; mustChangePassword:boolean; }
