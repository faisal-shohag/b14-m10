declare global {
  namespace Express {
    interface AuthUser {
      id: string;
      email: string;
      name: string;
      role: 'passenger' | 'operator' | 'admin';
    }
    interface Request {
      id?: string;
      user?: AuthUser;
    }
  }
}
export {};
