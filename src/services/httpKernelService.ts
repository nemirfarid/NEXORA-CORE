import type {
  ApiErrorCode,
  ApiResult,
  CoreContext,
  CoreRegistry,
  CoreAuditResponse,
  CoreUsersResponse,
  CoreRolesResponse,
  CreateApplicationInput,
  CreateDemoUserInput,
  CreateIntegrationInput,
  CreateModuleInput,
  IKernelApiContract,
} from '../contracts/kernelApi';
import type {
  AuditEvent,
  DemoUser,
  IntegrationContract,
  KernelSettings,
  KernelSnapshot,
  RegisteredApplication,
  RegisteredModule,
} from '../types/kernel';
import type { AccessTokenProvider } from './accessTokenProvider';

const API_CONTRACT_VERSION = 'nexora.core.v0.2';

function failure<T>(code: ApiErrorCode, message: string): ApiResult<T> {
  return {
    ok: false,
    error: { code, message },
    contractVersion: API_CONTRACT_VERSION,
  };
}

function success<T>(data: T): ApiResult<T> {
  return { ok: true, data, contractVersion: API_CONTRACT_VERSION };
}

function errorCodeForStatus(status: number): ApiErrorCode {
  if (status === 401) return 'SESSION_EXPIRED';
  if (status === 403) return 'PERMISSION_DENIED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'DUPLICATE_IDENTIFIER';
  if (status === 422) return 'VALIDATION_ERROR';
  if (status === 501) return 'NOT_IMPLEMENTED';
  if (status === 503) return 'SERVICE_UNAVAILABLE';
  return status >= 500 ? 'SERVER_ERROR' : 'NETWORK_ERROR';
}

export class HttpKernelService implements IKernelApiContract {
  private readonly baseUrl: string;

  constructor(
    baseUrl: string,
    private readonly getAccessToken: AccessTokenProvider,
  ) {
    const candidate = baseUrl.trim().replace(/\/+$/, '');
    try {
      const parsed = new URL(candidate);
      const allowedProtocol = parsed.protocol === 'https:' || parsed.protocol === 'http:';
      const secureInProduction = !import.meta.env.PROD || parsed.protocol === 'https:';
      this.baseUrl = allowedProtocol && secureInProduction && !parsed.username && !parsed.password
        ? candidate
        : '';
    } catch {
      this.baseUrl = '';
    }
  }

  private async request<T>(
    path: string,
    method: 'GET' | 'POST' | 'PATCH' = 'GET',
    body?: unknown,
  ): Promise<ApiResult<T>> {
    if (!this.baseUrl) {
      return failure('SERVICE_UNAVAILABLE', 'API_BASE_URL_NOT_CONFIGURED');
    }

    let token: string | null;
    try {
      token = await this.getAccessToken();
    } catch {
      return failure('AUTHENTICATION_REQUIRED', 'ACCESS_TOKEN_PROVIDER_UNAVAILABLE');
    }
    if (!token) {
      return failure('AUTHENTICATION_REQUIRED', 'AUTHENTICATION_REQUIRED');
    }

    try {
      const response = await fetch(new URL(path, this.baseUrl), {
        method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: 'omit',
        cache: 'no-store',
      });

      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const record = payload && typeof payload === 'object'
          ? payload as Record<string, unknown>
          : {};
        const errorRecord = record.error && typeof record.error === 'object'
          ? record.error as Record<string, unknown>
          : {};
        const message = typeof errorRecord.message === 'string'
          ? errorRecord.message
          : typeof record.detail === 'string'
            ? record.detail
            : errorCodeForStatus(response.status);
        return failure(errorCodeForStatus(response.status), message);
      }

      const record = payload && typeof payload === 'object'
        ? payload as Record<string, unknown>
        : null;
      const data = record && 'data' in record ? record.data : payload;
      if (data === null || data === undefined) {
        return failure('SERVER_ERROR', 'EMPTY_API_RESPONSE');
      }
      return success(data as T);
    } catch {
      return failure('NETWORK_ERROR', 'API_NETWORK_ERROR');
    }
  }

  getCoreContext(): Promise<ApiResult<CoreContext>> {
    return this.request('/api/v1/core/context');
  }

  getCoreRegistry(): Promise<ApiResult<CoreRegistry>> {
    return this.request('/api/v1/core/registry');
  }

  getCoreAuditEvents(applicationSlug: string, limit = 50): Promise<ApiResult<CoreAuditResponse>> {
    const query = new URLSearchParams({ application_slug: applicationSlug, limit: String(limit) });
    return this.request(`/api/v1/core/audit-events?${query.toString()}`);
  }

  getCoreUsers(applicationSlug: string): Promise<ApiResult<CoreUsersResponse>> {
    const query = new URLSearchParams({ application_slug: applicationSlug });
    return this.request(`/api/v1/core/users?${query.toString()}`);
  }

  getCoreRoles(applicationSlug: string): Promise<ApiResult<CoreRolesResponse>> {
    const query = new URLSearchParams({ application_slug: applicationSlug });
    return this.request(`/api/v1/core/roles?${query.toString()}`);
  }

  getSnapshot(): Promise<ApiResult<KernelSnapshot>> {
    return this.request('/api/v1/core/snapshot');
  }

  registerApplication(input: CreateApplicationInput): Promise<ApiResult<RegisteredApplication>> {
    return this.request('/api/v1/core/applications', 'POST', input);
  }

  registerModule(input: CreateModuleInput): Promise<ApiResult<RegisteredModule>> {
    return this.request('/api/v1/core/modules', 'POST', input);
  }

  registerIntegration(input: CreateIntegrationInput): Promise<ApiResult<IntegrationContract>> {
    return this.request('/api/v1/core/integrations/contracts', 'POST', input);
  }

  createDemoUser(_input: CreateDemoUserInput): Promise<ApiResult<DemoUser>> {
    return Promise.resolve(failure('NOT_IMPLEMENTED', 'REAL_USER_PROVISIONING_IS_NOT_EXPOSED'));
  }

  acknowledgeAlert(alertId: string): Promise<ApiResult<{ id: string }>> {
    return this.request(`/api/v1/core/alerts/${encodeURIComponent(alertId)}/acknowledgement`, 'POST', {});
  }

  appendAuditEvent(_event: Omit<AuditEvent, 'id' | 'timestamp'>): Promise<ApiResult<AuditEvent>> {
    return Promise.resolve(failure('PERMISSION_DENIED', 'AUDIT_EVENTS_ARE_SERVER_GENERATED'));
  }

  updateSettings(patch: Partial<KernelSettings>): Promise<ApiResult<KernelSettings>> {
    return this.request('/api/v1/core/settings', 'PATCH', patch);
  }

  resetDemoSnapshot(): Promise<ApiResult<KernelSnapshot>> {
    return Promise.resolve(failure('NOT_IMPLEMENTED', 'DEMO_RESET_IS_LOCAL_ONLY'));
  }
}
