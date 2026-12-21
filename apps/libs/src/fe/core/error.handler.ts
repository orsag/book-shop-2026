import { Injectable, inject } from '@angular/core';
import { ToastService } from '@service';

// Define your error codes as a const object for better type inference
export const ErrorCodes = {
  FETCH_PRODUCTS: 'AUTH_001',
  FETCH_PRODUCT: 'FETCH_PRODUCT',
  PREMIUM: 'PREMIUM',
  REGISTER: 'REGISTER',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  REFRESH: 'REFRESH',
  TOGGLE_FAVORITE: 'TOGGLE_FAVORITE',
  UPDATE_PROFILE: 'UPDATE_PROFILE',
  LOAD_PROFILE: 'LOAD_PROFILE',
  PRODUCT_UPDATE: 'PRODUCT_UPDATE',
  PRODUCT_CREATE: 'PRODUCT_CREATE',
  PRODUCT_DELETE: 'PRODUCT_DELETE',
  CHECKOUT: 'CHECKOUT',
  NOT_FOUND: 'REQ_404',
  FORCE_LOGOUT: 'FORCE_LOGOUT',
  PAGE_NOT_FOUND: 'PAGE_NOT_FOUND',
} as const;

export const SuccessCodes = {
  REGISTER: 'REGISTER',
  PREMIUM: 'PREMIUM',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  REFRESH: 'REFRESH',
  UPDATE_PROFILE: 'UPDATE_PROFILE',
  LOAD_PROFILE: 'LOAD_PROFILE',
  PRODUCT_UPDATE: 'PRODUCT_UPDATE',
  PRODUCT_CREATE: 'PRODUCT_CREATE',
  PRODUCT_DELETE: 'PRODUCT_DELETE',
  BOOK_SAVE: 'BOOK_SAVE',
  CHECKOUT: 'CHECKOUT',
} as const;

// Map the codes to user-friendly messages
const ErrorMessages: Record<string, string> = {
  [ErrorCodes.REGISTER]: 'Failed to register new user',
  [ErrorCodes.FETCH_PRODUCTS]: 'Failed to load product',
  [ErrorCodes.FETCH_PRODUCT]: 'Failed to load detail',
  [ErrorCodes.PREMIUM]: 'Premium check failed',
  [ErrorCodes.LOGIN]: 'Login failed',
  [ErrorCodes.LOGOUT]: 'Logout failed',
  [ErrorCodes.REFRESH]: 'Refresh failed',
  [ErrorCodes.TOGGLE_FAVORITE]: 'Toggle Favorite failed',
  [ErrorCodes.UPDATE_PROFILE]: 'Update profile failed',
  [ErrorCodes.LOAD_PROFILE]: 'Load profile failed',
  [ErrorCodes.NOT_FOUND]: 'The requested resource was not found.',
  [ErrorCodes.PRODUCT_UPDATE]: 'Product update failed',
  [ErrorCodes.PRODUCT_CREATE]: 'Product create failed',
  [ErrorCodes.PRODUCT_DELETE]: 'Product delete failed',
  [ErrorCodes.CHECKOUT]: 'Checkout failed',
  [ErrorCodes.FORCE_LOGOUT]: 'User was logged out.',
  [ErrorCodes.PAGE_NOT_FOUND]: 'Page was not found.',
};

const SuccessMessages: Record<string, string> = {
  [SuccessCodes.REGISTER]: 'Register successful',
  [SuccessCodes.LOGIN]: 'Login successful',
  [SuccessCodes.LOGOUT]: 'Logout successful',
  [SuccessCodes.REFRESH]: 'Refresh successful',
  [SuccessCodes.UPDATE_PROFILE]: 'Update profile successful',
  [SuccessCodes.LOAD_PROFILE]: 'Load profile successful',
  [SuccessCodes.PRODUCT_UPDATE]: 'Product update successful',
  [SuccessCodes.PRODUCT_CREATE]: 'Product create successful',
  [SuccessCodes.PRODUCT_DELETE]: 'Product delete successful',
  [SuccessCodes.BOOK_SAVE]: 'Book save LC successful',
  [SuccessCodes.CHECKOUT]: 'Order created successful ',
};

const DEFAULT_ERROR_MESSAGE = 'An unexpected error occurred.';
const DEFAULT_SUCCESS_MESSAGE = 'Successfully received a response.';

@Injectable({ providedIn: 'root' })
export class ErrorService {
  private toast = inject(ToastService);

  handleError(errorCode: string | null | undefined): void {
    const message = ErrorMessages[errorCode ?? ''] || DEFAULT_ERROR_MESSAGE;
    this.toast.alert(message, 6000);
  }

  handleSuccess(successCode: string | null | undefined): void {
    const message =
      SuccessMessages[successCode ?? ''] || DEFAULT_SUCCESS_MESSAGE;
    this.toast.success(message);
  }
}
