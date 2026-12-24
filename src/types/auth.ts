export type AuthProviderType = 'google.com' | 'password' | 'demo';

export type DemoUserRole = 'Gestor Executivo';

export interface DemoUserRecord {
  id: string;
  name: string;
  email: string;
  role: DemoUserRole;
  salt: string;
  passwordHash: string;
  createdAt: string;
  isSeededDemo: true;
}

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  roleLabel: string;
  signedInAt: string;
  provider: AuthProviderType;
  emailVerified: boolean;
  photoURL?: string;
  isSeededDemo?: boolean;
}

export interface DemoAccountPreset {
  name: string;
  email: string;
  password: string;
  role: DemoUserRole;
}

export type AuthMode = 'login' | 'register' | 'recover';
