export interface JwtPayload {
  sub: string; // The user ID (Subject)
  username: string;
  isAdmin: boolean;
  email: string;
  iat?: number; // Issued at
  exp?: number; // Expiration
  [key: string]: any;
}

export interface AuthenticatedUser {
  userId: string;
  username: string;
  isAdmin: boolean;
  email: string;
}

// 1. Setup global type declaration for Hono Context Variables
export type MyEnvVariables = {
  user: AuthenticatedUser;
  /** Set to true to opt a response out of the ApiResponse envelope */
  skipTransform?: boolean;
};

export type HonoEnv = {
  Variables: MyEnvVariables;
};
