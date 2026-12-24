import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type User } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Blueprint validation constants synced with firebase-blueprint.json
export const USER_PROFILE_LIMITS = {
  UID_MAX: 128,
  UID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 254,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  PHOTO_URL_MAX: 500,
  PHOTO_URL_PATTERN: /^https:\/\/.*/,
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function resolveAuthProviderId(user: User): 'google.com' | 'password' {
  return user.providerData.some((p) => p.providerId === 'google.com')
    ? 'google.com'
    : 'password';
}

export function resolveDisplayName(user: User, fallbackName?: string): string {
  const raw =
    fallbackName?.trim() ||
    user.displayName?.trim() ||
    user.email?.split('@')[0]?.trim() ||
    'Usuário';
  return raw.slice(0, USER_PROFILE_LIMITS.DISPLAY_NAME_MAX);
}

/**
 * Syncs the authenticated user's profile to Firestore strictly under /users/{uid}.
 * Skips writes while emailVerified is false (required by security rules), and skips
 * no-op updates when the stored profile is already up to date.
 */
export async function syncUserProfile(user: User, preferredName?: string): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  if (!USER_PROFILE_LIMITS.UID_PATTERN.test(user.uid) || user.uid.length > USER_PROFILE_LIMITS.UID_MAX) {
    return;
  }
  const email = user.email.trim();
  if (email.length > USER_PROFILE_LIMITS.EMAIL_MAX || !USER_PROFILE_LIMITS.EMAIL_PATTERN.test(email)) {
    return;
  }

  const displayName = resolveDisplayName(user, preferredName);
  const rawPhoto = user.photoURL?.trim() ?? '';
  const validPhotoURL =
    rawPhoto &&
    rawPhoto.length <= USER_PROFILE_LIMITS.PHOTO_URL_MAX &&
    USER_PROFILE_LIMITS.PHOTO_URL_PATTERN.test(rawPhoto)
      ? rawPhoto
      : undefined;
  const provider = resolveAuthProviderId(user);
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        provider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (validPhotoURL) {
        payload.photoURL = validPhotoURL;
      }
      await setDoc(ref, payload);
      return;
    }

    const current = snap.data();
    const currentPhoto = typeof current.photoURL === 'string' ? current.photoURL : undefined;
    const needsUpdate =
      current.displayName !== displayName ||
      (validPhotoURL !== undefined && currentPhoto !== validPhotoURL);

    if (needsUpdate) {
      const patch: Record<string, unknown> = {
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (validPhotoURL !== undefined) {
        patch.photoURL = validPhotoURL;
      }
      await updateDoc(ref, patch);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Informe um endereço de e-mail válido.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta cadastrada com este e-mail.';
    case 'auth/weak-password':
      return 'A senha é muito fraca. Utilize pelo menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'O login com o Google foi cancelado antes da conclusão.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para continuar.';
    case 'auth/operation-not-allowed':
      return 'O login por e-mail e senha ainda não foi ativado no console do Firebase. Use "Entrar com Google" ou ative o provedor E-mail/Senha em Authentication > Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'Este domínio ainda não está autorizado no Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Falha de conexão com o servidor de autenticação. Verifique sua internet.';
    case 'auth/account-exists-with-different-credential':
      return 'Este e-mail já está associado a outro método de login (ex.: Google).';
    default:
      return 'Não foi possível concluir a autenticação. Tente novamente.';
  }
}
