import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoginPage } from './login';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { UserStore } from '@store';
import { LoadingService } from '@service';
import { of } from 'rxjs';

describe('Login', () => {
  let component: LoginPage;
  let fixture: ComponentFixture<LoginPage>;
  let mockUserStore: any;
  let loadingService: LoadingService;

  beforeEach(async () => {
    mockUserStore = {
      isLoggedIn: signal(false),
      login: vi.fn().mockReturnValue(of({ success: true })),
      register: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: UserStore, useValue: mockUserStore },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    loadingService = TestBed.inject(LoadingService);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should be disabled if no user name is entered', () => {
    component.username.set('');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;

    expect(submitBtn.disabled).toBe(true);
  });

  it('should be enabled if user name is filled', () => {
    component.username.set('testuser');
    component.password.set('password');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;

    expect(submitBtn.disabled).toBe(false);
  });

  it('should be disabled if loading service reports an active login request', () => {
    component.username.set('testuser');
    component.password.set('password');

    // simulate a tagged HTTP request in flight (as loadingInterceptor would)
    loadingService.track('login');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    const spinner = compiled.querySelector('.loading-spinner');

    expect(submitBtn.disabled).toBe(true);
    expect(spinner).toBeTruthy();
  });

  it('should be called onLogin when name is filled', async () => {
    component.username.set('knihomol123');
    component.password.set('password');
    fixture.detectChanges();

    // Vyvolanie odoslania formulára
    await component.onLogin();

    expect(mockUserStore.login).toHaveBeenCalledWith({
      username: 'knihomol123',
      password: 'password',
    });
  });

  it('should not call store.login(), if name is empty string with spaces', async () => {
    component.username.set('   ');
    fixture.detectChanges();

    await component.onLogin();

    expect(mockUserStore.login).not.toHaveBeenCalled();
  });

  it('should call login after submit btn clicked', () => {
    component.username.set('martin_orsag');
    component.password.set('password');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector(
      'button[title="submit-login-btn"]',
    ) as HTMLButtonElement;

    if (submitBtn) {
      submitBtn.click();
      expect(mockUserStore.login).toHaveBeenCalledWith({
        username: 'martin_orsag',
        password: 'password',
      });
    }
  });

  it.each([
    ['invalid email', 'nope', 'martin', 'secret1'],
    ['short username', 'm@example.com', 'ab', 'secret1'],
    ['short password', 'm@example.com', 'martin', '12345'],
  ])('should block registration: %s', (_name, email, username, password) => {
    component.registerMode.set(true);
    component.email.set(email);
    component.username.set(username);
    component.password.set(password);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button[title="submit-register-btn"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('p.text-error').length).toBe(
      1,
    );

    component.onRegister();
    expect(mockUserStore.register).not.toHaveBeenCalled();
  });

  it('should register when all fields are valid', () => {
    component.registerMode.set(true);
    component.email.set('m@example.com');
    component.username.set('martin');
    component.password.set('secret1');
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector('button[title="submit-register-btn"]')
      .click();

    expect(mockUserStore.register).toHaveBeenCalledWith({
      email: 'm@example.com',
      username: 'martin',
      password: 'secret1',
    });
  });
});
