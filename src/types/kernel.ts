export type LanguageCode = 'fr' | 'ar' | 'en';
export type TextDirection = 'ltr' | 'rtl';

export type SectionId =
  | 'dashboard'
  | 'applications'
  | 'modules'
  | 'integrations'
  | 'users'
  | 'roles'
  | 'audit'
  | 'settings';

export type AppStatus = 'operational' | 'staging' | 'isolated' | 'maintenance';
export type IsolationPolicy = 'strict-isolated' | 'contract-mediated';

export interface RegisteredApplication {
  id: string;
  code: string;
  name: string;
  domain: string;
  namespace: string;
  status: AppStatus;
  isolationPolicy: IsolationPolicy;
  crossAppReadAllowed: false;
  ownerUnit: string;
  apiContractVersion: string;
  description: Record<LanguageCode, string>;
  registeredAt: string;
  moduleCount: number;
  integrationCount: number;
}

export type ModuleStatus = 'active' | 'ready' | 'draft';

export interface RegisteredModule {
  id: string;
  key: string;
  name: string;
  appId: string; // 'CORE' or specific application id
  version: string;
  category: 'identity' | 'catalog' | 'scheduling' | 'messaging' | 'compliance' | 'ledger';
  status: ModuleStatus;
  isolationBoundary: string;
  contractEndpoint: string;
  updatedAt: string;
  description: Record<LanguageCode, string>;
}

export type IntegrationProtocol = 'REST_CONTRACT' | 'EVENT_BUS' | 'WEBHOOK_SPEC';
export type IntegrationStatus = 'configured' | 'draft' | 'verified';

export interface IntegrationContract {
  id: string;
  name: string;
  appId: string;
  protocol: IntegrationProtocol;
  targetScope: string;
  endpointPattern: string;
  authMode: 'MOCK_CONTRACT_ONLY';
  status: IntegrationStatus;
  schemaVersion: string;
  payloadExample: string;
  description: Record<LanguageCode, string>;
}

export interface DemoUser {
  id: string;
  displayName: string;
  handle: string;
  appId: string;
  roleId: string;
  status: 'demo-active' | 'demo-paused';
  createdAt: string;
  note: string;
}

export interface RolePermissionRow {
  resource: string;
  read: boolean;
  write: boolean;
  export: boolean;
  crossApp: false;
}

export interface RoleDefinition {
  id: string;
  name: Record<LanguageCode, string>;
  appScope: string;
  isolationRule: Record<LanguageCode, string>;
  description: Record<LanguageCode, string>;
  permissions: RolePermissionRow[];
}

export type AuditSeverity = 'info' | 'warning' | 'notice';

export interface AuditEvent {
  id: string;
  timestamp: string;
  appId: string;
  actorLabel: string;
  action: string;
  resource: string;
  severity: AuditSeverity;
  summary: Record<LanguageCode, string>;
}

export interface SystemAlert {
  id: string;
  severity: 'info' | 'warning' | 'notice';
  appId: string;
  timestamp: string;
  title: Record<LanguageCode, string>;
  detail: Record<LanguageCode, string>;
  acknowledged: boolean;
}

export interface KernelSettings {
  language: LanguageCode;
  enforceStrictIsolation: boolean;
  contractValidationMode: 'strict' | 'advisory';
  showDemoWatermarkNotice: boolean;
}

export interface KernelSnapshot {
  metadata: {
    project: 'NEXORA CORE';
    version: '0.1.0';
    mode: 'DEMO_LOCAL_ONLY';
    exportedAt: string;
  };
  applications: RegisteredApplication[];
  modules: RegisteredModule[];
  integrations: IntegrationContract[];
  users: DemoUser[];
  roles: RoleDefinition[];
  auditLog: AuditEvent[];
  alerts: SystemAlert[];
  settings: KernelSettings;
}
