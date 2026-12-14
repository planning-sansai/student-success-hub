import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API_BASE } from './api.config';
import { AuthService } from './services/auth.service';
import { sessionExpiryInterceptor } from './session-expiry.interceptor';

describe('expired sessions', () => {
  const tokenKey = 'student_success_token';
  const userKey = 'student_success_user';
  const router = { navigate: vi.fn().mockResolvedValue(true) };
  let auth: AuthService;
  let http: HttpClient;
  let requests: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem(tokenKey, 'current-token');
    localStorage.setItem(userKey, JSON.stringify({ id: 10, role: 'admin' }));
    router.navigate.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionExpiryInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    requests = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    requests.verify();
  });

  it('clears the current session and redirects once after concurrent 401s', () => {
    const url = `${API_BASE}/competitions`;
    for (let i = 0; i < 2; i++) {
      http.post(url, {}, { headers: auth.headers() }).subscribe({ error: () => {} });
    }
    for (const request of requests.match(url)) {
      request.flush(null, { status: 401, statusText: 'Unauthorized' });
    }
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(tokenKey)).toBeNull();
    expect(localStorage.getItem(userKey)).toBeNull();
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/login'], {
      queryParams: { reason: 'session-expired' },
      replaceUrl: true,
    });
  });

  it('returns login errors to the form without redirecting', () => {
    const error = vi.fn();
    const url = `${API_BASE}/login`;
    auth.login('admin', 'incorrect').subscribe({ error });
    requests.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(error).toHaveBeenCalledOnce();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('preserves the current session when a request with an older token fails', () => {
    const url = `${API_BASE}/me`;
    http.get(url, { headers: { Authorization: 'Bearer old-token' } })
      .subscribe({ error: () => {} });
    requests.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('checks the saved session with /me and returns expiry to the route guard', () => {
    const result = vi.fn();
    auth.checkSavedSession().subscribe(result);
    const request = requests.expectOne(`${API_BASE}/me`);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer current-token');
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(result).toHaveBeenCalledWith('expired');
    expect(auth.isAuthenticated()).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('keeps a saved session if /me is temporarily unavailable', () => {
    const result = vi.fn();
    auth.checkSavedSession().subscribe(result);
    requests.expectOne(`${API_BASE}/me`).flush(null, {
      status: 503,
      statusText: 'Service Unavailable',
    });
    expect(result).toHaveBeenCalledWith('continue');
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('skips the startup request for visitors without a saved token', () => {
    auth.expireSession('Bearer current-token');
    const result = vi.fn();
    auth.checkSavedSession().subscribe(result);
    requests.expectNone(`${API_BASE}/me`);
    expect(result).toHaveBeenCalledWith('continue');
  });
});
