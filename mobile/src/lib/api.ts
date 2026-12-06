import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type {
  ApiSummary,
  ApiSyncResult,
  ApiTransaction,
  ApiTransactionList,
  Application,
  ApplicationStatus,
  AuthResponse,
  Role,
  Transaction,
} from '@/types';

/**
 * En desarrollo, Metro conoce la IP de la maquina que sirve la app. Usarla
 * evita tener que configurar la IP a mano en el celular. EXPO_PUBLIC_API_URL
 * siempre tiene prioridad (util para un backend desplegado).
 */
function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:4000/api/v1`;
  }
  return Platform.OS === 'android'
    ? 'http://10.0.2.2:4000/api/v1'
    : 'http://localhost:4000/api/v1';
}

export const API_BASE_URL = resolveBaseUrl();

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
};

/**
 * El plan free de Render duerme el servicio y la primera peticion puede tardar
 * ~30-50 s en despertar. Un timeout corto hacia que el login fallara en el APK.
 */
const DEFAULT_TIMEOUT_MS = 45_000;

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const payload = (await response.json().catch(() => null)) as
      | (T & { error?: string; details?: { path: string; message: string }[] })
      | null;

    if (!response.ok) {
      throw new ApiError(
        payload?.error ?? 'No pudimos completar la solicitud.',
        response.status,
        payload?.details,
      );
    }
    if (!payload) throw new ApiError('La respuesta del servidor llegó vacía.', response.status);
    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(
        'El servidor está tardando. Si es la primera vez del día puede estar despertando: espera unos segundos e intenta de nuevo.',
        0,
      );
    }
    throw new ApiError(
      'No hay conexión con el servidor. Revisa tu red o espera unos segundos e intenta de nuevo.',
      0,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },

  register(
    name: string,
    email: string,
    password: string,
    role: Role = 'estudiante',
    company?: string,
  ): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { name, email, password, role, ...(company ? { company } : {}) },
    });
  },

  forgotPassword(email: string): Promise<{ message: string; devCode?: string }> {
    return request<{ message: string; devCode?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  },

  resetPassword(
    email: string,
    code: string,
    password: string,
  ): Promise<{ message: string }> {
    return request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: { email, code, password },
    });
  },

  createApplication(
    token: string,
    application: { offerId: string; offerTitle: string; company: string; matchPct: number },
  ): Promise<Application> {
    return request<Application>('/applications', { method: 'POST', token, body: application });
  },

  myApplications(token: string): Promise<{ items: Application[] }> {
    return request<{ items: Application[] }>('/applications/me', { token });
  },

  companyApplications(token: string): Promise<{ items: Application[] }> {
    return request<{ items: Application[] }>('/applications/company', { token });
  },

  updateApplicationStatus(
    token: string,
    id: string,
    status: Exclude<ApplicationStatus, 'enviada'>,
  ): Promise<Application> {
    return request<Application>(`/applications/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      token,
      body: { status },
    });
  },

  listTransactions(token: string, month: string): Promise<ApiTransactionList> {
    return request<ApiTransactionList>(`/finance/transactions?month=${encodeURIComponent(month)}`, {
      token,
    });
  },

  summary(token: string, month: string): Promise<ApiSummary> {
    return request<ApiSummary>(`/finance/summary?month=${encodeURIComponent(month)}`, { token });
  },

  createTransaction(token: string, tx: Transaction): Promise<ApiTransaction> {
    return request<ApiTransaction>('/finance/transactions', {
      method: 'POST',
      token,
      body: toApiPayload(tx),
    });
  },

  syncTransactions(token: string, transactions: Transaction[]): Promise<ApiSyncResult> {
    return request<ApiSyncResult>('/finance/transactions/sync', {
      method: 'POST',
      token,
      body: { transactions: transactions.map(toApiPayload) },
    });
  },

  health(): Promise<{ status: string }> {
    return request<{ status: string }>('/health', { timeoutMs: 20_000 });
  },
};

function toApiPayload(tx: Transaction) {
  return {
    clientId: tx.clientId,
    type: tx.type,
    ...(tx.bucket ? { bucket: tx.bucket } : {}),
    amountCop: tx.amountCop,
    description: tx.description,
    date: tx.date,
  };
}
