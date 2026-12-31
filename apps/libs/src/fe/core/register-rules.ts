export interface RegisterForm {
  email: string;
  username: string;
  password: string;
}

// Keep in sync with the backend's RegisterDto, which has the final say
export const USERNAME_MIN_LENGTH = 3;
export const PASSWORD_MIN_LENGTH = 6;

/** Tells which registration fields are valid. */
export function checkRegisterForm({ email, username, password }: RegisterForm) {
  return {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
    username: username.trim().length >= USERNAME_MIN_LENGTH,
    password:
      password.trim().length > 0 && password.length >= PASSWORD_MIN_LENGTH,
  };
}
