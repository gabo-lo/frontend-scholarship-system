import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@mean/auth';

import { SideNav } from './side-nav';

describe('SideNav', () => {
  let component: SideNav;
  let fixture: ComponentFixture<SideNav>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SideNav],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({
              id: '1',
              username: 'admin_caf1',
              fullName: 'Admin Cafetería Central',
              email: 'admin.caf1@beca.com',
              roles: ['Admin'],
              tenantName: 'Cafetería Central',
            }),
            hasAnyRole: (roles: string[]) => roles.includes('Admin'),
            logout: () => undefined,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SideNav);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('activeSection', '');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the tenant context', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.tenant-context-name')?.textContent).toContain(
      'Cafetería Central',
    );
  });

  it('should render the logout action', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.logout')?.textContent).toContain('Cerrar sesión');
  });
});
