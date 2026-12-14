import { HttpContextToken } from '@angular/common/http';

export const VERIFYING_SESSION = new HttpContextToken(() => false);
