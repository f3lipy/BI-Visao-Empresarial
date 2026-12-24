import type { AuthSession, DemoAccountPreset, DemoUserRecord } from '../types/auth';

const USERS_STORAGE_KEY = 'bi_visao_empresarial_demo_users_v1';

/**
 * Single fixed demo account preserved intentionally for exploration.
 * Password cannot be changed or recovered.
 */
export const DEMO_ACCOUNT_PRESET: DemoAccountPreset = {
  name: 'Marius Corvello',
  email: 'demo@visaoempresarial.com.br',
  password: 'Demo@123',
  role: 'Gestor Executivo',
};

export const DEMO_ACCOUNT_PRESETS: DemoAccountPreset[] = [DEMO_ACCOUNT_PRESET];

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const arr = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
    return bytesToHex(arr);
  }
  for (let i = 0; i < arr.length; i++) {
    arr[i] = Math.floor(Math.random() * 256);
  }
  return bytesToHex(arr);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isSeededDemoEmail(email: string): boolean {
  return normalizeEmail(email) === normalizeEmail(DEMO_ACCOUNT_PRESET.email);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

export function getPasswordStrength(password: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!password) return { level: 0, label: '' };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { level: 1, label: 'Simples' };
  if (score === 2) return { level: 2, label: 'Média' };
  return { level: 3, label: 'Forte' };
}

function readStoredDemoRecord(): DemoUserRecord | null {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const match = parsed.find(
      (u): u is DemoUserRecord =>
        Boolean(u) &&
        typeof u.email === 'string' &&
        typeof u.passwordHash === 'string' &&
        typeof u.salt === 'string' &&
        normalizeEmail(u.email) === normalizeEmail(DEMO_ACCOUNT_PRESET.email)
    );
    return match ?? null;
  } catch {
    return null;
  }
}

/**
 * Ensures only the single Gestor Executivo demo account exists in localStorage,
 * purging any removed demo accounts (such as Analista de BI and Visualizador).
 */
export async function ensureDemoUserSeeded(): Promise<DemoUserRecord> {
  const existing = readStoredDemoRecord();
  if (existing && existing.isSeededDemo) {
    // Re-write cleanly if legacy extra records were present
    try {
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 1) {
          localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([existing]));
        }
      }
    } catch {
      // Ignore storage errors
    }
    return existing;
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(DEMO_ACCOUNT_PRESET.password, salt);
  const record: DemoUserRecord = {
    id: 'demo_user_executivo',
    name: DEMO_ACCOUNT_PRESET.name,
    email: normalizeEmail(DEMO_ACCOUNT_PRESET.email),
    role: DEMO_ACCOUNT_PRESET.role,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
    isSeededDemo: true,
  };

  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([record]));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return record;
}

export async function authenticateDemoUser(
  email: string,
  password: string
): Promise<{ session?: AuthSession; error?: string }> {
  const normalized = normalizeEmail(email);
  if (!isSeededDemoEmail(normalized)) {
    return { error: 'E-mail ou senha incorretos.' };
  }
  if (!password) {
    return { error: 'Digite sua senha.' };
  }

  const demoUser = await ensureDemoUserSeeded();
  const candidateHash = await hashPassword(password, demoUser.salt);
  if (candidateHash !== demoUser.passwordHash) {
    return { error: 'Senha incorreta para a conta de demonstração.' };
  }

  return {
    session: {
      userId: demoUser.id,
      name: demoUser.name,
      email: demoUser.email,
      roleLabel: demoUser.role,
      signedInAt: new Date().toISOString(),
      provider: 'demo',
      emailVerified: true,
      isSeededDemo: true,
    },
  };
}
