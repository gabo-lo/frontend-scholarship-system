import { Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '@mean/auth';
import { PageHeader } from '@mean/shared';

@Component({
  selector: 'app-profile',
  imports: [PageHeader, MatCardModule, MatIconModule, MatDividerModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  private readonly authService = inject(AuthService);

  readonly user = this.authService.currentUser;
  readonly rolesLabel = computed(() => this.user()?.roles.join(', ') ?? '—');
  readonly tenantLabel = computed(
    () => this.user()?.tenantName ?? 'Todas las cafeterías',
  );
  readonly initials = computed(() => {
    const name = this.user()?.fullName?.trim() ?? '';
    if (!name) return '?';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });
}
