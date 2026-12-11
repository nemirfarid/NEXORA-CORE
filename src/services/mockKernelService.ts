import type {
  ApiResult,
  CreateApplicationInput,
  CreateDemoUserInput,
  CreateIntegrationInput,
  CreateModuleInput,
  IKernelApiContract,
} from '../contracts/kernelApi';
import { INITIAL_KERNEL_SNAPSHOT } from '../data/mockKernelData';
import type {
  AuditEvent,
  DemoUser,
  IntegrationContract,
  KernelSettings,
  KernelSnapshot,
  RegisteredApplication,
  RegisteredModule,
} from '../types/kernel';

const STORAGE_KEY = 'nexora_core_v0_1_demo_snapshot';

function cloneInitialSnapshot(): KernelSnapshot {
  return JSON.parse(JSON.stringify(INITIAL_KERNEL_SNAPSHOT)) as KernelSnapshot;
}

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function fail<T>(
  code: NonNullable<ApiResult<T>['error']>['code'],
  message: string,
  field?: string
): ApiResult<T> {
  return {
    ok: false,
    error: { code, message, field },
    contractVersion: 'nexora.core.v0.1',
  };
}

function succeed<T>(data: T): ApiResult<T> {
  return {
    ok: true,
    data,
    contractVersion: 'nexora.core.v0.1',
  };
}

export class LocalMockKernelService implements IKernelApiContract {
  private readStorage(): KernelSnapshot {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = cloneInitialSnapshot();
        this.writeStorage(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw) as KernelSnapshot;
      if (!parsed || !Array.isArray(parsed.applications) || !parsed.settings) {
        const fresh = cloneInitialSnapshot();
        this.writeStorage(fresh);
        return fresh;
      }
      return parsed;
    } catch {
      return cloneInitialSnapshot();
    }
  }

  private writeStorage(snapshot: KernelSnapshot): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }

  async getSnapshot(): Promise<ApiResult<KernelSnapshot>> {
    return succeed(this.readStorage());
  }

  async registerApplication(
    input: CreateApplicationInput
  ): Promise<ApiResult<RegisteredApplication>> {
    const code = input.code.trim().toUpperCase();
    const name = input.name.trim();
    const domain = input.domain.trim();
    const ownerUnit = input.ownerUnit.trim();

    if (!/^[A-Z0-9_-]{3,16}$/.test(code)) {
      return fail(
        'VALIDATION_ERROR',
        'INVALID_APP_CODE',
        'code'
      );
    }
    if (name.length < 2 || name.length > 40) {
      return fail('VALIDATION_ERROR', 'INVALID_APP_NAME', 'name');
    }
    if (domain.length < 3 || domain.length > 60) {
      return fail('VALIDATION_ERROR', 'INVALID_APP_DOMAIN', 'domain');
    }
    if (ownerUnit.length < 2 || ownerUnit.length > 60) {
      return fail('VALIDATION_ERROR', 'INVALID_OWNER_UNIT', 'ownerUnit');
    }

    const snapshot = this.readStorage();
    const slug = code.toLowerCase().replace(/[^a-z0-9]/g, '');
    const id = `nx-app-${slug}`;
    const namespace = `ns://${slug}.nexora.local`;

    if (
      snapshot.applications.some(
        (app) => app.code === code || app.id === id || app.namespace === namespace
      )
    ) {
      return fail('DUPLICATE_IDENTIFIER', 'DUPLICATE_APP_CODE', 'code');
    }

    const newApp: RegisteredApplication = {
      id,
      code,
      name,
      domain,
      namespace,
      status: 'staging',
      isolationPolicy: 'strict-isolated',
      crossAppReadAllowed: false,
      ownerUnit,
      apiContractVersion: '1.0-draft',
      description: {
        fr: input.descriptionFr.trim() || `Espace applicatif isolé ${name}.`,
        en: input.descriptionEn.trim() || `Isolated application workspace ${name}.`,
        ar: input.descriptionAr.trim() || `مساحة تطبيق معزولة لـ ${name}.`,
      },
      registeredAt: todayDate(),
      moduleCount: 0,
      integrationCount: 0,
    };

    snapshot.applications.push(newApp);
    snapshot.auditLog.unshift({
      id: `aud-${Date.now().toString().slice(-6)}`,
      timestamp: nowTimestamp(),
      appId: newApp.id,
      actorLabel: 'demo.core.operator',
      action: 'APP_REGISTERED',
      resource: newApp.namespace,
      severity: 'info',
      summary: {
        fr: `Enregistrement fictif de l’application ${code} avec cloisonnement strict.`,
        en: `Mock registration of application ${code} with strict isolation.`,
        ar: `تسجيل تجريبي للتطبيق ${code} مع تفعيل العزل الصارم.`,
      },
    });
    this.writeStorage(snapshot);
    return succeed(newApp);
  }

  async registerModule(input: CreateModuleInput): Promise<ApiResult<RegisteredModule>> {
    const key = input.key.trim().toLowerCase();
    const name = input.name.trim();
    const version = input.version.trim();

    if (!/^[a-z0-9]+(\.[a-z0-9_-]+){1,3}$/.test(key)) {
      return fail('VALIDATION_ERROR', 'INVALID_MODULE_KEY', 'key');
    }
    if (name.length < 3 || name.length > 50) {
      return fail('VALIDATION_ERROR', 'INVALID_MODULE_NAME', 'name');
    }
    if (!/^\d+\.\d+\.\d+$/.test(version)) {
      return fail('VALIDATION_ERROR', 'INVALID_SEMVER', 'version');
    }

    const snapshot = this.readStorage();
    if (
      input.appId !== 'CORE' &&
      !snapshot.applications.some((a) => a.id === input.appId)
    ) {
      return fail('NOT_FOUND', 'UNKNOWN_APPLICATION', 'appId');
    }
    if (snapshot.modules.some((m) => m.key === key)) {
      return fail('DUPLICATE_IDENTIFIER', 'DUPLICATE_MODULE_KEY', 'key');
    }

    const targetApp = snapshot.applications.find((a) => a.id === input.appId);
    const boundary = targetApp ? targetApp.namespace : 'kernel-global';
    const appSlug = targetApp ? targetApp.code.toLowerCase() : 'core';

    const newModule: RegisteredModule = {
      id: `mod-${Date.now().toString().slice(-6)}`,
      key,
      name,
      appId: input.appId,
      version,
      category: input.category,
      status: 'draft',
      isolationBoundary: boundary,
      contractEndpoint: `/contracts/v0.1/${appSlug}/${key.replace(/\./g, '/')}`,
      updatedAt: todayDate(),
      description: {
        fr: input.descriptionFr.trim() || `Module contractuel ${name} en brouillon local.`,
        en: input.descriptionEn.trim() || `Contractual module ${name} in local draft.`,
        ar: input.descriptionAr.trim() || `وحدة تعاقدية ${name} في وضع المسودة المحلية.`,
      },
    };

    snapshot.modules.push(newModule);
    if (targetApp) {
      targetApp.moduleCount += 1;
    }
    snapshot.auditLog.unshift({
      id: `aud-${Date.now().toString().slice(-6)}`,
      timestamp: nowTimestamp(),
      appId: input.appId,
      actorLabel: 'demo.core.operator',
      action: 'MODULE_REGISTERED',
      resource: `${key}@${version}`,
      severity: 'info',
      summary: {
        fr: `Ajout fictif du module ${key} dans la frontière ${boundary}.`,
        en: `Mock addition of module ${key} inside boundary ${boundary}.`,
        ar: `إضافة تجريبية للوحدة ${key} ضمن الحدود ${boundary}.`,
      },
    });
    this.writeStorage(snapshot);
    return succeed(newModule);
  }

  async registerIntegration(
    input: CreateIntegrationInput
  ): Promise<ApiResult<IntegrationContract>> {
    const name = input.name.trim();
    const targetScope = input.targetScope.trim().toLowerCase();
    const endpointPattern = input.endpointPattern.trim();

    if (name.length < 3 || name.length > 60) {
      return fail('VALIDATION_ERROR', 'INVALID_INTEGRATION_NAME', 'name');
    }
    if (!/^[a-z0-9._-]{4,50}$/.test(targetScope)) {
      return fail('VALIDATION_ERROR', 'INVALID_TARGET_SCOPE', 'targetScope');
    }
    if (endpointPattern.length < 6 || endpointPattern.length > 100) {
      return fail('VALIDATION_ERROR', 'INVALID_ENDPOINT_PATTERN', 'endpointPattern');
    }
    if (/api[_-]?key|secret|bearer|token|password/i.test(endpointPattern)) {
      return fail('ISOLATION_POLICY_VIOLATION', 'CREDENTIALS_FORBIDDEN_IN_DEMO', 'endpointPattern');
    }

    const snapshot = this.readStorage();
    const targetApp = snapshot.applications.find((a) => a.id === input.appId);
    if (!targetApp) {
      return fail('NOT_FOUND', 'UNKNOWN_APPLICATION', 'appId');
    }

    const newContract: IntegrationContract = {
      id: `int-${Date.now().toString().slice(-6)}`,
      name,
      appId: input.appId,
      protocol: input.protocol,
      targetScope,
      endpointPattern,
      authMode: 'MOCK_CONTRACT_ONLY',
      status: 'draft',
      schemaVersion: '2026.1',
      payloadExample: JSON.stringify(
        {
          contract: 'nexora.integration.v0.1',
          appId: targetApp.id,
          namespace: targetApp.namespace,
          scope: targetScope,
          credentialsIncluded: false,
          mockDataOnly: true,
        },
        null,
        2
      ),
      description: {
        fr: input.descriptionFr.trim() || `Contrat d’intégration local pour ${targetApp.code}.`,
        en: input.descriptionEn.trim() || `Local integration contract for ${targetApp.code}.`,
        ar: input.descriptionAr.trim() || `عقد تكامل محلي لتطبيق ${targetApp.code}.`,
      },
    };

    snapshot.integrations.push(newContract);
    targetApp.integrationCount += 1;
    snapshot.auditLog.unshift({
      id: `aud-${Date.now().toString().slice(-6)}`,
      timestamp: nowTimestamp(),
      appId: input.appId,
      actorLabel: 'demo.core.operator',
      action: 'INTEGRATION_CONTRACT_CREATED',
      resource: targetScope,
      severity: 'notice',
      summary: {
        fr: `Création du contrat d’intégration fictif ${name} (sans clé API).`,
        en: `Created mock integration contract ${name} (zero API keys).`,
        ar: `إنشاء عقد تكامل تجريبي ${name} بدون أي مفاتيح برمجية.`,
      },
    });
    this.writeStorage(snapshot);
    return succeed(newContract);
  }

  async createDemoUser(input: CreateDemoUserInput): Promise<ApiResult<DemoUser>> {
    const displayName = input.displayName.trim();
    const handle = input.handle.trim().toLowerCase();

    if (displayName.length < 3 || displayName.length > 50) {
      return fail('VALIDATION_ERROR', 'INVALID_DISPLAY_NAME', 'displayName');
    }
    if (!/^[a-z0-9._-]{4,36}$/.test(handle)) {
      return fail('VALIDATION_ERROR', 'INVALID_HANDLE', 'handle');
    }
    if (handle.includes('@')) {
      return fail('ISOLATION_POLICY_VIOLATION', 'NO_REAL_EMAIL_IN_DEMO', 'handle');
    }

    const snapshot = this.readStorage();
    if (
      input.appId !== 'CORE' &&
      !snapshot.applications.some((a) => a.id === input.appId)
    ) {
      return fail('NOT_FOUND', 'UNKNOWN_APPLICATION', 'appId');
    }
    if (snapshot.users.some((u) => u.handle === handle)) {
      return fail('DUPLICATE_IDENTIFIER', 'DUPLICATE_HANDLE', 'handle');
    }

    const newUser: DemoUser = {
      id: `usr-demo-${Date.now().toString().slice(-5)}`,
      displayName: displayName.includes('Démo') || displayName.includes('Demo')
        ? displayName
        : `${displayName} (Demo)`,
      handle,
      appId: input.appId,
      roleId: input.roleId,
      status: 'demo-active',
      createdAt: todayDate(),
      note: input.note.trim() || 'Profil fictif — démonstration locale',
    };

    snapshot.users.push(newUser);
    snapshot.auditLog.unshift({
      id: `aud-${Date.now().toString().slice(-6)}`,
      timestamp: nowTimestamp(),
      appId: input.appId,
      actorLabel: 'demo.core.operator',
      action: 'DEMO_USER_ADDED',
      resource: handle,
      severity: 'info',
      summary: {
        fr: `Ajout d’un profil de démonstration fictif (${handle}) sans mot de passe.`,
        en: `Added fictitious demonstration profile (${handle}) with no credentials.`,
        ar: `إضافة ملف مستخدم تجريبي (${handle}) بدون كلمة مرور.`,
      },
    });
    this.writeStorage(snapshot);
    return succeed(newUser);
  }

  async acknowledgeAlert(alertId: string): Promise<ApiResult<{ id: string }>> {
    const snapshot = this.readStorage();
    const target = snapshot.alerts.find((a) => a.id === alertId);
    if (!target) {
      return fail('NOT_FOUND', 'ALERT_NOT_FOUND');
    }
    target.acknowledged = true;
    this.writeStorage(snapshot);
    return succeed({ id: alertId });
  }

  async appendAuditEvent(
    event: Omit<AuditEvent, 'id' | 'timestamp'>
  ): Promise<ApiResult<AuditEvent>> {
    const snapshot = this.readStorage();
    const record: AuditEvent = {
      ...event,
      id: `aud-${Date.now().toString().slice(-6)}`,
      timestamp: nowTimestamp(),
    };
    snapshot.auditLog.unshift(record);
    this.writeStorage(snapshot);
    return succeed(record);
  }

  async updateSettings(
    patch: Partial<KernelSettings>
  ): Promise<ApiResult<KernelSettings>> {
    const snapshot = this.readStorage();
    if (patch.enforceStrictIsolation === false) {
      return fail(
        'ISOLATION_POLICY_VIOLATION',
        'STRICT_ISOLATION_LOCKED_V01',
        'enforceStrictIsolation'
      );
    }
    snapshot.settings = {
      ...snapshot.settings,
      ...patch,
      enforceStrictIsolation: true,
    };
    this.writeStorage(snapshot);
    return succeed(snapshot.settings);
  }

  async resetDemoSnapshot(): Promise<ApiResult<KernelSnapshot>> {
    const fresh = cloneInitialSnapshot();
    const current = this.readStorage();
    fresh.settings.language = current.settings.language;
    this.writeStorage(fresh);
    return succeed(fresh);
  }
}

export const kernelService: IKernelApiContract = new LocalMockKernelService();
