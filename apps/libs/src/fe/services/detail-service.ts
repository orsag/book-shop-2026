import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PremiumStatus, UserDetailSmall } from '@store/libs';
import { CreateUserDetailDto as UserDetail } from '@api';
import { HttpClient } from '@angular/common/http';
import { withLoadingKey } from '../core/loading.interceptor';

@Injectable({
  providedIn: 'root',
})
export class DetailService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/user-detail';

  updateUserDetail(
    userId: string,
    updated: Partial<UserDetailSmall>,
  ): Observable<UserDetail> {
    return this.http.patch<UserDetail>(`${this.API_URL}/${userId}`, updated, {
      context: withLoadingKey('profile'),
    });
  }

  getUserDetailById(userId: string): Observable<UserDetail> {
    return this.http.get<UserDetail>(`${this.API_URL}/${userId}`, {
      context: withLoadingKey('profile'),
    });
  }

  findPremiumStatus(userId: string): Observable<PremiumStatus> {
    return this.http.get<PremiumStatus>(`${this.API_URL}/premium/${userId}`, {
      context: withLoadingKey('login'),
    });
  }
}
