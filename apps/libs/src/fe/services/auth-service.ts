import { inject, Injectable } from '@angular/core';
import { User } from '@store/libs';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { withLoadingKey } from '../core/loading.interceptor';

export interface LoginResponse {
  user: User;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private apiUrl = '/api/auth';

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      {
        username,
        password,
      },
      {
        context: withLoadingKey('login'),
      },
    );
  }

  register(credentials: {
    email: string;
    username: string;
    password: string;
  }): Observable<{ user: User }> {
    const { email, username, password } = credentials;
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/register`,
      {
        email,
        username,
        password,
      },
      {
        context: withLoadingKey('register'),
      },
    );
  }

  // NOTE: intentionally untagged - silent background refresh
  getUser(username: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}`, {
      params: { username },
    });
  }

  logout(): Observable<object> {
    return this.http.get(`${this.apiUrl}/logout`, {
      context: withLoadingKey('logout'),
    });
  }

  updateUserFavorites(favorites: string[]): Observable<User> {
    // optimistic UI handles feedback; not tracked globally
    return this.http.patch<User>(`${this.apiUrl}/favorites`, { favorites });
  }

  updateProfile(updates: Partial<User>): Observable<User> {
    return this.http.patch<User>(
      `${this.apiUrl}/update`,
      { updates },
      {
        context: withLoadingKey('profile'),
      },
    );
  }
}
