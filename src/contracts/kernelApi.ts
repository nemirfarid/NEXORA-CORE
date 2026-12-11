import type {
  AuditEvent,
  DemoUser,
  IntegrationContract,
  IntegrationProtocol,
  KernelSettings,
  KernelSnapshot,
  RegisteredApplication,
  RegisteredModule,
} from '../types/kernel';

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'DUPLICATE_IDENTIFIER'
  | 'ISOLATION_POLICY_VIOLATION'
  | 'NOT_FOUND'
  | 'SIMULATED_TRANSPORT_ERROR'
  | 'AUTHENTICATION_REQUIRED'
  | 'SESSION_EXPIRED'
  | 'PERMISSION_DENIED'
  | 'SERVICE_UNAVAILABLE'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'NOT_IMPLEMENTED';

export interface CoreContext {
  contract_version: 'nexora.core.context.v1';
  principal: { issuer: string; subject: string };
  identity: { registered: boolean; active: boolean };
  applications: Array<{
    slug: string;
    name: string;
    membership_active: true;
    module_count: number | null;
  }>;
}


export interface CoreRegistryModule {
  id: string;
  module_key: string;
  display_name: string;
  is_enabled: boolean;
  created_at: string | null;
}

export interface CoreRegistryApplication {
  id: string;
  slug: string;
  name: string;
  module_count: number;
  modules: CoreRegistryModule[];
}

export interface CoreRegistry {
  contract_version: 'nexora.core.registry.v1';
  applications: CoreRegistryApplication[];
}

export interface CoreAuditEvent {
  id: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  outcome: string;
  actor_subject: string;
  request_id: string | null;
  metadata: Record<string, unknown>;
  occurred_at: string | null;
}

export interface CoreAuditResponse {
  contract_version: 'nexora.core.audit.v1';
  application_slug: string;
  events: CoreAuditEvent[];
}

export interface CoreUserRecord {
  identity_id: string;
  subject: string;
  identity_active: boolean;
  membership_id: string;
  membership_active: boolean;
  role_codes: string[];
}

export interface CoreUsersResponse {
  contract_version: 'nexora.core.users.v1';
  application_slug: string;
  users: CoreUserRecord[];
}

export interface CoreRoleRecord {
  id: string;
  code: string;
  description: string | null;
  is_system: boolean;
  permissions: string[];
}

export interface CoreRolesResponse {
  contract_version: 'nexora.core.roles.v1';
  application_slug: string;
  roles: CoreRoleRecord[];
}

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  field?: string;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: ApiError;
  contractVersion: 'nexora.core.v0.1' | 'nexora.core.v0.2';
}

export interface CreateApplicationInput {
  code: string;
  name: string;
  domain: string;
  ownerUnit: string;
  descriptionFr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface CreateModuleInput {
  key: string;
  name: string;
  appId: string;
  version: string;
  category: RegisteredModule['category'];
  descriptionFr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface CreateIntegrationInput {
  name: string;
  appId: string;
  protocol: IntegrationProtocol;
  targetScope: string;
  endpointPattern: string;
  descriptionFr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface CreateDemoUserInput {
  displayName: string;
  handle: string;
  appId: string;
  roleId: string;
  note: string;
}

export interface ApiContractEndpointSpec {
  id: string;
  method: 'GET' | 'POST' | 'PATCH';
  path: string;
  scope: string;
  summary: string;
  isolationGuarantee: string;
}

/**
 * Future Independent Backend API Contract for NEXORA CORE.
 * The local demo adapter remains the default. The HTTP adapter is opt-in and requires
 * an externally configured OIDC access-token provider and deployed API routes.
 */
export interface IKernelApiContract {
  getSnapshot(): Promise<ApiResult<KernelSnapshot>>;
  getCoreContext?(): Promise<ApiResult<CoreContext>>;
  getCoreRegistry?(): Promise<ApiResult<CoreRegistry>>;
  getCoreAuditEvents?(applicationSlug: string, limit?: number): Promise<ApiResult<CoreAuditResponse>>;
  getCoreUsers?(applicationSlug: string): Promise<ApiResult<CoreUsersResponse>>;
  getCoreRoles?(applicationSlug: string): Promise<ApiResult<CoreRolesResponse>>;
  registerApplication(input: CreateApplicationInput): Promise<ApiResult<RegisteredApplication>>;
  registerModule(input: CreateModuleInput): Promise<ApiResult<RegisteredModule>>;
  registerIntegration(input: CreateIntegrationInput): Promise<ApiResult<IntegrationContract>>;
  createDemoUser(input: CreateDemoUserInput): Promise<ApiResult<DemoUser>>;
  acknowledgeAlert(alertId: string): Promise<ApiResult<{ id: string }>>;
  appendAuditEvent(event: Omit<AuditEvent, 'id' | 'timestamp'>): Promise<ApiResult<AuditEvent>>;
  updateSettings(patch: Partial<KernelSettings>): Promise<ApiResult<KernelSettings>>;
  resetDemoSnapshot(): Promise<ApiResult<KernelSnapshot>>;
}

export const FUTURE_API_CONTRACT_SPEC: ApiContractEndpointSpec[] = [
  {
    id: 'ep-core-context',
    method: 'GET',
    path: '/api/v1/core/context',
    scope: 'core.context.read',
    summary: 'Read the authenticated caller identity state and active application memberships.',
    isolationGuarantee: 'Returns only the caller identity and enabled app memberships; no provisioning or business data.',
  },
  {
    id: 'ep-kernel-snapshot',
    method: 'GET',
    path: '/api/v1/core/snapshot',
    scope: 'core.snapshot.read',
    summary: 'Load the control-plane snapshot required by the current dashboard UI.',
    isolationGuarantee: 'Returns CORE registry metadata only; no application business records.',
  },
  {
    id: 'ep-apps-list',
    method: 'GET',
    path: '/api/v1/core/applications',
    scope: 'core.registry.read',
    summary: 'List registered independent application descriptors and namespace boundaries.',
    isolationGuarantee: 'Returns metadata descriptors only; zero tenant payload access.',
  },
  {
    id: 'ep-apps-register',
    method: 'POST',
    path: '/api/v1/core/applications',
    scope: 'core.registry.write',
    summary: 'Register a new logical application space with an isolated namespace ID.',
    isolationGuarantee: 'Enforces unique appId and sets crossAppReadAllowed=false by default.',
  },
  {
    id: 'ep-modules-register',
    method: 'POST',
    path: '/api/v1/core/modules',
    scope: 'core.modules.write',
    summary: 'Bind a modular capability to a specific application namespace or core kernel.',
    isolationGuarantee: 'Modules are scoped to a single appId logical boundary.',
  },
  {
    id: 'ep-integrations-spec',
    method: 'GET',
    path: '/api/v1/core/integrations/contracts',
    scope: 'core.integrations.read',
    summary: 'Retrieve declared REST, event bus, and webhook contract definitions.',
    isolationGuarantee: 'Contracts never expose secret credentials or cross-app tokens.',
  },
  {
    id: 'ep-audit-stream',
    method: 'GET',
    path: '/api/v1/core/audit-events',
    scope: 'core.audit.read',
    summary: 'Query immutable governance events across kernel control-plane operations.',
    isolationGuarantee: 'Records control-plane metadata only; omits application business records.',
  },
];
