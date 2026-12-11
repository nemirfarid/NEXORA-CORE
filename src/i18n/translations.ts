import type { LanguageCode, SectionId, TextDirection } from '../types/kernel';

export function getDirection(lang: LanguageCode): TextDirection {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

export interface TranslationDictionary {
  brand: {
    title: string;
    version: string;
    demoBanner: string;
    demoShort: string;
  };
  nav: Record<SectionId, string>;
  common: {
    all: string;
    core: string;
    searchPlaceholder: string;
    status: string;
    namespace: string;
    application: string;
    actions: string;
    inspect: string;
    close: string;
    cancel: string;
    save: string;
    create: string;
    reset: string;
    exportJson: string;
    exportCsv: string;
    demoOnlyNotice: string;
    noCredentialsNotice: string;
    strictIsolationBadge: string;
    crossAppDenied: string;
    emptyTitle: string;
    emptyAction: string;
    loadingPreview: string;
    simulateError: string;
    clearError: string;
    simulatedErrorTitle: string;
    simulatedErrorBody: string;
    apiConnectionErrorTitle: string;
    retry: string;
    coreContextTitle: string;
    coreContextContract: string;
    coreContextIdentity: string;
    coreContextRegistered: string;
    coreContextUnregistered: string;
    coreContextInactive: string;
    coreContextApplications: string;
    coreContextNoApplications: string;
    coreContextModuleCount: string;
    coreContextUnavailable: string;
    apiSnapshotUnavailableTitle: string;
    apiSnapshotUnavailable: string;
    coreRegistryTitle: string;
    coreRegistryUnavailable: string;
    coreRegistryNoApplications: string;
    coreRegistryModuleCount: string;
    coreRegistryLoading: string;
    active: string;
    inactive: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    kpiApps: string;
    kpiAppsMeta: string;
    kpiModules: string;
    kpiModulesMeta: string;
    kpiIntegrations: string;
    kpiIntegrationsMeta: string;
    kpiKernelHealth: string;
    kpiKernelHealthValue: string;
    kpiKernelHealthMeta: string;
    isolationTitle: string;
    isolationSubtitle: string;
    recentActivityTitle: string;
    alertsTitle: string;
    acknowledge: string;
    acknowledged: string;
    viewAllAudit: string;
    registerAppCta: string;
  };
  applications: {
    title: string;
    subtitle: string;
    registerBtn: string;
    appIdLabel: string;
    domainLabel: string;
    ownerLabel: string;
    isolationLabel: string;
    crossAppLabel: string;
    contractVersionLabel: string;
    modulesCountLabel: string;
    integrationsCountLabel: string;
    formTitle: string;
    codeField: string;
    codeHint: string;
    nameField: string;
    domainField: string;
    ownerField: string;
    descField: string;
    isolationNote: string;
  };
  modules: {
    title: string;
    subtitle: string;
    registerBtn: string;
    moduleKey: string;
    category: string;
    version: string;
    boundary: string;
    endpoint: string;
    formTitle: string;
    keyHint: string;
    versionHint: string;
  };
  integrations: {
    title: string;
    subtitle: string;
    registerBtn: string;
    protocol: string;
    scope: string;
    endpointPattern: string;
    authMode: string;
    inspectContract: string;
    contractPreviewTitle: string;
    futureEndpointsTitle: string;
    futureEndpointsSubtitle: string;
    formTitle: string;
  };
  users: {
    title: string;
    subtitle: string;
    addBtn: string;
    warningBanner: string;
    displayName: string;
    handle: string;
    role: string;
    note: string;
    formTitle: string;
    handleHint: string;
    apiSubtitle: string;
    selectApplication: string;
    selectApplicationPlaceholder: string;
    chooseApplication: string;
    noApplications: string;
    noUsers: string;
    loading: string;
    accessDenied: string;
    subject: string;
    identityStatus: string;
    membershipStatus: string;
    assignedRoles: string;
  };
  roles: {
    title: string;
    subtitle: string;
    mockupNotice: string;
    scopeLabel: string;
    isolationRuleLabel: string;
    resourceCol: string;
    readCol: string;
    writeCol: string;
    exportCol: string;
    crossAppCol: string;
    allowed: string;
    denied: string;
    apiSubtitle: string;
    selectApplication: string;
    selectApplicationPlaceholder: string;
    chooseApplication: string;
    noApplications: string;
    noRoles: string;
    loading: string;
    accessDenied: string;
    systemRole: string;
    customRole: string;
    permissionsList: string;
  };
  audit: {
    title: string;
    subtitle: string;
    timestamp: string;
    actor: string;
    action: string;
    resource: string;
    severity: string;
    summary: string;
    allSeverities: string;
    apiSubtitle: string;
    selectApplication: string;
    selectApplicationPlaceholder: string;
    chooseApplication: string;
    noApplications: string;
    noEvents: string;
    loading: string;
    accessDenied: string;
    outcome: string;
    requestId: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageTitle: string;
    languageDesc: string;
    directionLabel: string;
    isolationTitle: string;
    isolationDesc: string;
    isolationToggleLabel: string;
    isolationLockedHint: string;
    contractModeTitle: string;
    contractModeDesc: string;
    exportTitle: string;
    exportDesc: string;
    resetTitle: string;
    resetDesc: string;
    resetConfirm: string;
    resetSuccess: string;
    testStatesTitle: string;
    testStatesDesc: string;
  };
  errors: Record<string, string>;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  fr: {
    brand: {
      title: 'NEXORA CORE',
      version: 'v0.1.0',
      demoBanner:
        'Prototype technique v0.1.0 — Données fictives uniquement · Aucune authentification réelle ni connexion externe',
      demoShort: 'Données fictives uniquement',
    },
    nav: {
      dashboard: 'Tableau de bord',
      applications: 'Applications',
      modules: 'Modules',
      integrations: 'Intégrations',
      users: 'Utilisateurs',
      roles: 'Rôles & Permissions',
      audit: 'Journal d’audit',
      settings: 'Paramètres',
    },
    common: {
      all: 'Tout',
      core: 'Noyau',
      searchPlaceholder: 'Rechercher par identifiant, nom ou espace...',
      status: 'Statut',
      namespace: 'Espace logique',
      application: 'Application',
      actions: 'Actions',
      inspect: 'Inspecter',
      close: 'Fermer',
      cancel: 'Annuler',
      save: 'Enregistrer',
      create: 'Créer',
      reset: 'Réinitialiser',
      exportJson: 'Exporter JSON',
      exportCsv: 'Exporter CSV',
      demoOnlyNotice: 'Mode démonstration local — aucune donnée réelle importée.',
      noCredentialsNotice: 'Aucun mot de passe, jeton ou clé API stocké.',
      strictIsolationBadge: 'Règle illustrative — démo locale',
      crossAppDenied: 'Accès inter-applications interdit par défaut',
      emptyTitle: 'Aucun élément ne correspond aux filtres actuels',
      emptyAction: 'Réinitialiser les filtres',
      loadingPreview: 'Prévisualiser chargement',
      simulateError: 'Tester état d’erreur',
      clearError: 'Rétablir la vue',
      simulatedErrorTitle: 'Erreur simulée du contrat d’API',
      simulatedErrorBody:
        'Démonstration de gestion d’incident : le noyau a interrompu la requête locale sans compromettre l’isolation des applications.',
      apiConnectionErrorTitle: 'Connexion au noyau impossible',
      retry: 'Réessayer',
      coreContextTitle: 'Contexte authentifié du noyau',
      coreContextContract: 'Contrat',
      coreContextIdentity: 'Identité',
      coreContextRegistered: 'Enregistrée et active',
      coreContextUnregistered: 'Non provisionnée dans CORE',
      coreContextInactive: 'Enregistrée mais inactive',
      coreContextApplications: 'Applications autorisées',
      coreContextNoApplications: 'Aucune appartenance active',
      coreContextModuleCount: 'modules',
      coreContextUnavailable: 'Contexte CORE indisponible',
      apiSnapshotUnavailableTitle: 'Mode API limité au contexte authentifié',
      apiSnapshotUnavailable: 'Le backend ne fournit pas encore le snapshot complet du tableau de bord. Le contexte authentifié et le registre limité affichés ci-dessus proviennent de l’API. Les autres vues restent indisponibles en mode API ; aucune donnée de démonstration ne les remplace.',
      coreRegistryTitle: 'Registre CORE autorisé (données serveur)',
      coreRegistryUnavailable: 'Registre CORE indisponible',
      coreRegistryNoApplications: 'Aucune application avec un droit de lecture du registre.',
      coreRegistryModuleCount: 'modules autorisés',
      coreRegistryLoading: 'Chargement du registre serveur…',
      active: 'Actif',
      inactive: 'Désactivé',
    },
    dashboard: {
      title: 'Tableau de bord central',
      subtitle:
        'Vue de démonstration locale : ces indicateurs ne représentent pas un état opérationnel du backend.',
      kpiApps: 'Applications enregistrées',
      kpiAppsMeta: 'Espaces logiques indépendants',
      kpiModules: 'Modules enregistrés',
      kpiModulesMeta: 'Composants liés aux contrats',
      kpiIntegrations: 'Intégrations configurées',
      kpiIntegrationsMeta: 'Spécifications locales sans clé API',
      kpiKernelHealth: 'État général du noyau',
      kpiKernelHealthValue: 'Non évalué (démo)',
      kpiKernelHealthMeta: 'Aucune vérification runtime du backend',
      isolationTitle: 'Architecture de cloisonnement par application',
      isolationSubtitle:
        'Les espaces et règles affichés sont fictifs ; ils illustrent le modèle cible et ne prouvent pas un cloisonnement runtime.',
      recentActivityTitle: 'Activité récente (fictive)',
      alertsTitle: 'Alertes système fictives',
      acknowledge: 'Acquitter',
      acknowledged: 'Acquittée',
      viewAllAudit: 'Ouvrir le journal complet',
      registerAppCta: 'Enregistrer une application',
    },
    applications: {
      title: 'Registre des applications',
      subtitle:
        'Catalogue des applications indépendantes administrées par NEXORA CORE. Prêt à accueillir de nouveaux espaces sans refonte.',
      registerBtn: 'Nouvelle application',
      appIdLabel: 'Identifiant unique',
      domainLabel: 'Domaine métier',
      ownerLabel: 'Unité pilote',
      isolationLabel: 'Politique d’isolation',
      crossAppLabel: 'Lecture croisée',
      contractVersionLabel: 'Contrat API',
      modulesCountLabel: 'Modules',
      integrationsCountLabel: 'Intégrations',
      formTitle: 'Enregistrer un nouvel espace applicatif',
      codeField: 'Code applicatif',
      codeHint: '3 à 16 caractères majuscules (ex. FINIZY, LOGIZY)',
      nameField: 'Nom affiché',
      domainField: 'Domaine fonctionnel',
      ownerField: 'Entité responsable (démo)',
      descField: 'Description courte',
      isolationNote:
        'Toute nouvelle application est créée avec crossAppReadAllowed = false et un espace logique dédié.',
    },
    modules: {
      title: 'Registre des modules',
      subtitle:
        'Capacités modulaires rattachées au noyau ou strictement cloisonnées dans un espace applicatif.',
      registerBtn: 'Nouveau module',
      moduleKey: 'Clé du module',
      category: 'Catégorie',
      version: 'Version',
      boundary: 'Frontière logique',
      endpoint: 'Contrat cible',
      formTitle: 'Déclarer un module dans le registre',
      keyHint: 'Format segmenté en minuscules (ex. beautizy.loyalty.core)',
      versionHint: 'Version sémantique (ex. 0.1.0)',
    },
    integrations: {
      title: 'Registre des intégrations',
      subtitle:
        'Contrats d’API locaux, schémas de webhooks et spécifications d’événements pour les futures intégrations.',
      registerBtn: 'Nouveau contrat',
      protocol: 'Protocole',
      scope: 'Périmètre logique',
      endpointPattern: 'Point de contrat',
      authMode: 'Sécurité prototype',
      inspectContract: 'Voir le contrat',
      contractPreviewTitle: 'Spécification JSON du contrat',
      futureEndpointsTitle: 'Contrats d’API préparés pour le futur backend indépendant',
      futureEndpointsSubtitle:
        'Interfaces TypeScript découplées permettant de remplacer l’adaptateur local par une API distante sans modifier l’interface.',
      formTitle: 'Déclarer un contrat d’intégration fictif',
    },
    users: {
      title: 'Gestion des utilisateurs',
      subtitle:
        'Annuaire fictif de démonstration cloisonné par application. Aucun compte administrateur réel.',
      addBtn: 'Ajouter un profil démo',
      apiSubtitle: 'Identités et appartenances réelles retournées par CORE. Aucune création ni modification de compte.',
      selectApplication: 'Application autorisée',
      selectApplicationPlaceholder: 'Sélectionner une application',
      chooseApplication: 'Sélectionnez une application pour consulter ses appartenances.',
      noApplications: 'Aucune application autorisée disponible.',
      noUsers: 'Aucune identité rattachée à cette application.',
      loading: 'Chargement des identités…',
      accessDenied: 'Accès refusé : la permission users:read est requise.',
      subject: 'Sujet OIDC',
      identityStatus: 'État de l’identité',
      membershipStatus: 'État de l’appartenance',
      assignedRoles: 'Rôles attribués',
            warningBanner:
        'Données fictives uniquement : aucun mot de passe, aucun email réel et aucune session authentifiée.',
      displayName: 'Nom affiché',
      handle: 'Identifiant fictif',
      role: 'Rôle assigné',
      note: 'Note de périmètre',
      formTitle: 'Créer un profil utilisateur fictif',
      handleHint: 'Identifiant technique sans @ (ex. demo.beautizy.guest)',
    },
    roles: {
      title: 'Rôles et permissions',
      subtitle:
        'Maquette visuelle de gouvernance RBAC confirmant le verrouillage des accès inter-applications.',
      apiSubtitle: 'Rôles réellement attribués et permissions enregistrées pour une application. Consultation seule.',
      selectApplication: 'Application autorisée',
      selectApplicationPlaceholder: 'Sélectionner une application',
      chooseApplication: 'Sélectionnez une application pour consulter ses rôles.',
      noApplications: 'Aucune application autorisée disponible.',
      noRoles: 'Aucun rôle attribué à un membre actif de cette application.',
      loading: 'Chargement des rôles et permissions…',
      accessDenied: 'Accès refusé : la permission roles:read est requise.',
      systemRole: 'Rôle système',
      customRole: 'Rôle personnalisé',
      permissionsList: 'Permissions effectives du rôle',
            mockupNotice:
        'Maquette uniquement — matrice illustrative sans moteur d’authentification actif.',
      scopeLabel: 'Portée',
      isolationRuleLabel: 'Règle de cloisonnement',
      resourceCol: 'Ressource logique',
      readCol: 'Lecture',
      writeCol: 'Écriture',
      exportCol: 'Export',
      crossAppCol: 'Inter-apps',
      allowed: 'Autorisé',
      denied: 'Refusé',
    },
    audit: {
      title: 'Journal d’audit',
      subtitle:
        'Historique local d’événements fictifs retraçant les contrôles d’isolation et les actions du prototype.',
      timestamp: 'Horodatage',
      actor: 'Acteur fictif',
      action: 'Action',
      resource: 'Ressource',
      severity: 'Niveau',
      summary: 'Résumé',
      allSeverities: 'Tous niveaux',
      apiSubtitle: 'Événements réels fournis par l’API CORE, limités à une application autorisée.',
      selectApplication: 'Application autorisée',
      selectApplicationPlaceholder: 'Sélectionner une application',
      chooseApplication: 'Sélectionnez une application pour charger son journal.',
      noApplications: 'Aucune application autorisée disponible dans le registre.',
      noEvents: 'Aucun événement d’audit pour cette application.',
      loading: 'Chargement des événements d’audit…',
      accessDenied: 'Accès refusé : la permission audit:read est requise pour cette application.',
      outcome: 'Résultat',
      requestId: 'Identifiant de requête',
    },
    settings: {
      title: 'Paramètres généraux',
      subtitle:
        'Configuration linguistique (FR / AR / EN), direction d’affichage, export de structure et réinitialisation locale.',
      languageTitle: 'Langue et direction de l’interface',
      languageDesc:
        'Bascule instantanément les libellés et l’orientation RTL/LTR sur l’ensemble du noyau.',
      directionLabel: 'Orientation active',
      isolationTitle: 'Politique de cloisonnement par défaut',
      isolationDesc:
        'Garantit qu’aucune application ne peut consulter les données d’une autre dans cette version.',
      isolationToggleLabel: 'Cloisonnement strict entre applications',
      isolationLockedHint:
        'Verrouillé sur actif dans NEXORA CORE v0.1.0 pour préserver l’étanchéité logique.',
      contractModeTitle: 'Validation des contrats locaux',
      contractModeDesc: 'Contrôle la rigueur de validation des formulaires et schémas de démonstration.',
      exportTitle: 'Exportation et maintenabilité',
      exportDesc:
        'Téléchargez l’instantané JSON complet du registre local pour documentation ou reprise API.',
      resetTitle: 'Réinitialisation des données de démonstration',
      resetDesc:
        'Restaure les applications initiales (BEAUTIZY, MEDIZY, ILMIZY) et supprime les ajouts locaux.',
      resetConfirm: 'Réinitialiser le jeu de démo',
      resetSuccess: 'Les données de démonstration ont été restaurées.',
      testStatesTitle: 'Contrôles de résilience UI',
      testStatesDesc:
        'Outils de vérification visuelle pour inspecter les états de chargement et d’erreur.',
    },
    errors: {
      INVALID_APP_CODE: 'Le code doit contenir 3 à 16 caractères alphanumériques majuscules.',
      INVALID_APP_NAME: 'Le nom de l’application doit comporter entre 2 et 40 caractères.',
      INVALID_APP_DOMAIN: 'Veuillez préciser un domaine métier valide (3 à 60 caractères).',
      INVALID_OWNER_UNIT: 'Veuillez indiquer une unité pilote (2 à 60 caractères).',
      DUPLICATE_APP_CODE: 'Une application avec ce code ou cet espace logique existe déjà.',
      INVALID_MODULE_KEY: 'Clé invalide : utilisez un format segmenté en minuscules (ex. app.module.nom).',
      INVALID_MODULE_NAME: 'Le nom du module doit comporter entre 3 et 50 caractères.',
      INVALID_SEMVER: 'La version doit suivre le format sémantique X.Y.Z (ex. 0.1.0).',
      DUPLICATE_MODULE_KEY: 'Un module portant cette clé est déjà enregistré.',
      INVALID_INTEGRATION_NAME: 'Le nom du contrat doit comporter entre 3 et 60 caractères.',
      INVALID_TARGET_SCOPE: 'Périmètre invalide (4 à 50 caractères alphanumériques ou points).',
      INVALID_ENDPOINT_PATTERN: 'Veuillez saisir un modèle de point de contrat valide.',
      CREDENTIALS_FORBIDDEN_IN_DEMO:
        'Sécurité v0.1 : aucune clé API, mot de passe ou jeton ne peut être saisi.',
      INVALID_DISPLAY_NAME: 'Le nom affiché doit comporter entre 3 et 50 caractères.',
      INVALID_HANDLE: 'Identifiant invalide : 4 à 36 caractères sans espaces.',
      NO_REAL_EMAIL_IN_DEMO: 'N’utilisez pas d’adresse email réelle en mode démonstration.',
      DUPLICATE_HANDLE: 'Cet identifiant fictif existe déjà dans l’annuaire.',
      STRICT_ISOLATION_LOCKED_V01:
        'Impossible de désactiver le cloisonnement strict dans la version 0.1.0.',
      AUTHENTICATION_REQUIRED: 'Une authentification est requise pour accéder au serveur.',
      SESSION_EXPIRED: 'La session a expiré. Reconnectez-vous auprès du fournisseur d’identité.',
      PERMISSION_DENIED: 'Votre compte ne possède pas les autorisations nécessaires.',
      SERVICE_UNAVAILABLE: 'Le service API est indisponible ou mal configuré.',
      NETWORK_ERROR: 'Impossible de joindre le serveur NEXORA CORE.',
      SERVER_ERROR: 'Le serveur a rencontré une erreur inattendue.',
      NOT_IMPLEMENTED: 'Cette opération n’est pas encore disponible sur le serveur.',
      UNKNOWN_APPLICATION: 'L’application sélectionnée est introuvable.',
    },
  },
  en: {
    brand: {
      title: 'NEXORA CORE',
      version: 'v0.1.0',
      demoBanner:
        'Technical prototype v0.1.0 — Fictitious data only · No real accounts or external connections',
      demoShort: 'Fictitious data only',
    },
    nav: {
      dashboard: 'Dashboard',
      applications: 'Applications',
      modules: 'Modules',
      integrations: 'Integrations',
      users: 'Users',
      roles: 'Roles & Permissions',
      audit: 'Audit Log',
      settings: 'Settings',
    },
    common: {
      all: 'All',
      core: 'Core',
      searchPlaceholder: 'Search by identifier, name, or namespace...',
      status: 'Status',
      namespace: 'Logical Namespace',
      application: 'Application',
      actions: 'Actions',
      inspect: 'Inspect',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      create: 'Create',
      reset: 'Reset',
      exportJson: 'Export JSON',
      exportCsv: 'Export CSV',
      demoOnlyNotice: 'Local demonstration mode — no real application data imported.',
      noCredentialsNotice: 'No passwords, tokens, or API keys stored.',
      strictIsolationBadge: 'Illustrative rule — local demo',
      crossAppDenied: 'Cross-application access denied by default',
      emptyTitle: 'No items match the current filters',
      emptyAction: 'Reset filters',
      loadingPreview: 'Preview loading state',
      simulateError: 'Test error state',
      clearError: 'Restore view',
      simulatedErrorTitle: 'Simulated API contract error',
      simulatedErrorBody:
        'Error handling demonstration: the kernel halted the local request while preserving strict application isolation.',
      apiConnectionErrorTitle: 'Cannot connect to NEXORA CORE',
      retry: 'Retry',
      coreContextTitle: 'Authenticated core context',
      coreContextContract: 'Contract',
      coreContextIdentity: 'Identity',
      coreContextRegistered: 'Registered and active',
      coreContextUnregistered: 'Not provisioned in CORE',
      coreContextInactive: 'Registered but inactive',
      coreContextApplications: 'Authorized applications',
      coreContextNoApplications: 'No active memberships',
      coreContextModuleCount: 'modules',
      coreContextUnavailable: 'CORE context unavailable',
      apiSnapshotUnavailableTitle: 'API mode limited to authenticated context',
      apiSnapshotUnavailable: 'The backend does not yet provide the full dashboard snapshot. The authenticated context and limited registry shown above come from the API. Other views remain unavailable in API mode; no demonstration data replaces them.',
      coreRegistryTitle: 'Authorized CORE registry (server data)',
      coreRegistryUnavailable: 'CORE registry unavailable',
      coreRegistryNoApplications: 'No applications with registry read permission.',
      coreRegistryModuleCount: 'authorized modules',
      coreRegistryLoading: 'Loading server registry…',
      active: 'Enabled',
      inactive: 'Disabled',
    },
    dashboard: {
      title: 'Central Dashboard',
      subtitle:
        'Local demonstration view: these indicators do not represent the operational state of the backend.',
      kpiApps: 'Registered applications',
      kpiAppsMeta: 'Independent logical namespaces',
      kpiModules: 'Registered modules',
      kpiModulesMeta: 'Contract-bound components',
      kpiIntegrations: 'Configured integrations',
      kpiIntegrationsMeta: 'Local specs with zero API keys',
      kpiKernelHealth: 'Overall kernel status',
      kpiKernelHealthValue: 'Not evaluated (demo)',
      kpiKernelHealthMeta: 'No backend runtime verification',
      isolationTitle: 'Per-application isolation architecture',
      isolationSubtitle:
        'Displayed namespaces and rules are fictitious; they illustrate the target model and do not prove runtime isolation.',
      recentActivityTitle: 'Recent activity (mock)',
      alertsTitle: 'Mock system alerts',
      acknowledge: 'Acknowledge',
      acknowledged: 'Acknowledged',
      viewAllAudit: 'Open full audit log',
      registerAppCta: 'Register application',
    },
    applications: {
      title: 'Application Registry',
      subtitle:
        'Directory of independent applications governed by NEXORA CORE. Extensible for future apps without rebuilding.',
      registerBtn: 'Register application',
      appIdLabel: 'Unique Identifier',
      domainLabel: 'Business Domain',
      ownerLabel: 'Owner Unit',
      isolationLabel: 'Isolation Policy',
      crossAppLabel: 'Cross-App Read',
      contractVersionLabel: 'API Contract',
      modulesCountLabel: 'Modules',
      integrationsCountLabel: 'Integrations',
      formTitle: 'Register a new application namespace',
      codeField: 'Application Code',
      codeHint: '3–16 uppercase characters (e.g. FINIZY, LOGIZY)',
      nameField: 'Display Name',
      domainField: 'Functional Domain',
      ownerField: 'Owner Unit (demo)',
      descField: 'Short description',
      isolationNote:
        'Every new application is provisioned with crossAppReadAllowed = false and an isolated namespace.',
    },
    modules: {
      title: 'Module Registry',
      subtitle:
        'Modular capabilities attached to the kernel or strictly scoped inside an application namespace.',
      registerBtn: 'New module',
      moduleKey: 'Module Key',
      category: 'Category',
      version: 'Version',
      boundary: 'Logical Boundary',
      endpoint: 'Target Contract',
      formTitle: 'Declare a module in the registry',
      keyHint: 'Segmented lowercase key (e.g. beautizy.loyalty.core)',
      versionHint: 'Semantic version (e.g. 0.1.0)',
    },
    integrations: {
      title: 'Integration Registry',
      subtitle:
        'Local API contracts, webhook schemas, and event specifications prepared for future integrations.',
      registerBtn: 'New contract',
      protocol: 'Protocol',
      scope: 'Logical Scope',
      endpointPattern: 'Contract Endpoint',
      authMode: 'Prototype Security',
      inspectContract: 'View contract',
      contractPreviewTitle: 'JSON Contract Specification',
      futureEndpointsTitle: 'API contracts prepared for future independent backend',
      futureEndpointsSubtitle:
        'Decoupled TypeScript interfaces allowing the local adapter to be swapped for an HTTP client without altering UI components.',
      formTitle: 'Declare a mock integration contract',
    },
    users: {
      title: 'User Management',
      subtitle:
        'Fictitious demonstration directory scoped per application. Zero real administrator accounts.',
      addBtn: 'Add demo profile',
      apiSubtitle: 'Real identities and memberships returned by CORE. No account creation or changes.',
      selectApplication: 'Authorized application',
      selectApplicationPlaceholder: 'Select an application',
      chooseApplication: 'Select an application to inspect its memberships.',
      noApplications: 'No authorized applications are available.',
      noUsers: 'No identities are attached to this application.',
      loading: 'Loading identities…',
      accessDenied: 'Access denied: users:read permission is required.',
      subject: 'OIDC subject',
      identityStatus: 'Identity status',
      membershipStatus: 'Membership status',
      assignedRoles: 'Assigned roles',
            warningBanner:
        'Fictitious data only: no passwords, no real email addresses, and no live authenticated sessions.',
      displayName: 'Display Name',
      handle: 'Mock Handle',
      role: 'Assigned Role',
      note: 'Scope Note',
      formTitle: 'Create a fictitious demo user',
      handleHint: 'Technical handle without @ (e.g. demo.beautizy.guest)',
    },
    roles: {
      title: 'Roles & Permissions',
      subtitle:
        'Visual RBAC governance mockup confirming strict cross-application access lockdown.',
      apiSubtitle: 'Roles actually assigned and permissions recorded for one application. Read-only view.',
      selectApplication: 'Authorized application',
      selectApplicationPlaceholder: 'Select an application',
      chooseApplication: 'Select an application to inspect its roles.',
      noApplications: 'No authorized applications are available.',
      noRoles: 'No roles are assigned to active members of this application.',
      loading: 'Loading roles and permissions…',
      accessDenied: 'Access denied: roles:read permission is required.',
      systemRole: 'System role',
      customRole: 'Custom role',
      permissionsList: 'Effective role permissions',
            mockupNotice:
        'Mockup only — illustrative permission matrix with no active authentication engine.',
      scopeLabel: 'Scope',
      isolationRuleLabel: 'Isolation Rule',
      resourceCol: 'Logical Resource',
      readCol: 'Read',
      writeCol: 'Write',
      exportCol: 'Export',
      crossAppCol: 'Cross-App',
      allowed: 'Allowed',
      denied: 'Denied',
    },
    audit: {
      title: 'Audit Log',
      subtitle:
        'Local history of fictitious events tracking isolation checks and prototype operations.',
      timestamp: 'Timestamp',
      actor: 'Mock Actor',
      action: 'Action',
      resource: 'Resource',
      severity: 'Level',
      summary: 'Summary',
      allSeverities: 'All levels',
      apiSubtitle: 'Real events returned by the CORE API, scoped to one authorized application.',
      selectApplication: 'Authorized application',
      selectApplicationPlaceholder: 'Select an application',
      chooseApplication: 'Select an application to load its audit log.',
      noApplications: 'No authorized applications are available in the registry.',
      noEvents: 'No audit events for this application.',
      loading: 'Loading audit events…',
      accessDenied: 'Access denied: the audit:read permission is required for this application.',
      outcome: 'Outcome',
      requestId: 'Request ID',
    },
    settings: {
      title: 'General Settings',
      subtitle:
        'Language configuration (FR / AR / EN), text direction, structural export, and local demo reset.',
      languageTitle: 'Interface language and direction',
      languageDesc:
        'Instantly switches labels and RTL/LTR layout orientation across the entire kernel.',
      directionLabel: 'Active direction',
      isolationTitle: 'Default isolation policy',
      isolationDesc:
        'Ensures no application can inspect another application’s data in this version.',
      isolationToggleLabel: 'Strict cross-application isolation',
      isolationLockedHint:
        'Locked to active in NEXORA CORE v0.1.0 to guarantee logical separation.',
      contractModeTitle: 'Local contract validation',
      contractModeDesc: 'Controls validation strictness for demonstration forms and schemas.',
      exportTitle: 'Export and maintainability',
      exportDesc:
        'Download the full JSON snapshot of the local registry for documentation or API handoff.',
      resetTitle: 'Reset demonstration data',
      resetDesc:
        'Restores the initial applications (BEAUTIZY, MEDIZY, ILMIZY) and clears local additions.',
      resetConfirm: 'Reset demo dataset',
      resetSuccess: 'Demonstration data has been restored.',
      testStatesTitle: 'UI resilience controls',
      testStatesDesc: 'Visual verification tools to inspect loading and error states.',
    },
    errors: {
      INVALID_APP_CODE: 'Code must be 3 to 16 uppercase alphanumeric characters.',
      INVALID_APP_NAME: 'Application name must be between 2 and 40 characters.',
      INVALID_APP_DOMAIN: 'Please provide a valid domain (3 to 60 characters).',
      INVALID_OWNER_UNIT: 'Please specify an owner unit (2 to 60 characters).',
      DUPLICATE_APP_CODE: 'An application with this code or namespace already exists.',
      INVALID_MODULE_KEY: 'Invalid key: use segmented lowercase notation (e.g. app.module.name).',
      INVALID_MODULE_NAME: 'Module name must be between 3 and 50 characters.',
      INVALID_SEMVER: 'Version must follow semantic format X.Y.Z (e.g. 0.1.0).',
      DUPLICATE_MODULE_KEY: 'A module with this key is already registered.',
      INVALID_INTEGRATION_NAME: 'Contract name must be between 3 and 60 characters.',
      INVALID_TARGET_SCOPE: 'Invalid scope (4 to 50 alphanumeric characters or dots).',
      INVALID_ENDPOINT_PATTERN: 'Please enter a valid contract endpoint pattern.',
      CREDENTIALS_FORBIDDEN_IN_DEMO:
        'v0.1 Security: API keys, passwords, or tokens are not permitted.',
      INVALID_DISPLAY_NAME: 'Display name must be between 3 and 50 characters.',
      INVALID_HANDLE: 'Invalid handle: 4 to 36 characters with no spaces.',
      NO_REAL_EMAIL_IN_DEMO: 'Do not enter real email addresses in demonstration mode.',
      DUPLICATE_HANDLE: 'This mock handle already exists in the directory.',
      STRICT_ISOLATION_LOCKED_V01:
        'Strict isolation cannot be disabled in NEXORA CORE v0.1.0.',
      AUTHENTICATION_REQUIRED: 'Sign-in is required to access the backend.',
      SESSION_EXPIRED: 'Your session has expired. Sign in again with the identity provider.',
      PERMISSION_DENIED: 'Your account does not have the required permission.',
      SERVICE_UNAVAILABLE: 'The API service is unavailable or not configured.',
      NETWORK_ERROR: 'Could not reach the NEXORA CORE server.',
      SERVER_ERROR: 'The server encountered an unexpected error.',
      NOT_IMPLEMENTED: 'This operation is not available on the backend yet.',
      UNKNOWN_APPLICATION: 'Selected application could not be found.',
    },
  },
  ar: {
    brand: {
      title: 'NEXORA CORE',
      version: 'v0.1.0',
      demoBanner:
        'نموذج تقني أولي v0.1.0 — بيانات تجريبية فقط · بدون حسابات حقيقية أو اتصالات خارجية',
      demoShort: 'بيانات تجريبية فقط',
    },
    nav: {
      dashboard: 'لوحة التحكم',
      applications: 'سجل التطبيقات',
      modules: 'سجل الوحدات',
      integrations: 'سجل التكاملات',
      users: 'إدارة المستخدمين',
      roles: 'الأدوار والصلاحيات',
      audit: 'سجل التدقيق',
      settings: 'الإعدادات العامة',
    },
    common: {
      all: 'الكل',
      core: 'النواة',
      searchPlaceholder: 'ابحث بالمعرّف أو الاسم أو النطاق المنطقي...',
      status: 'الحالة',
      namespace: 'النطاق المنطقي',
      application: 'التطبيق',
      actions: 'إجراءات',
      inspect: 'معاينة',
      close: 'إغلاق',
      cancel: 'إلغاء',
      save: 'حفظ',
      create: 'إنشاء',
      reset: 'إعادة ضبط',
      exportJson: 'تصدير JSON',
      exportCsv: 'تصدير CSV',
      demoOnlyNotice: 'وضع العرض المحلي — لم يتم استيراد أي بيانات حقيقية.',
      noCredentialsNotice: 'لا يتم تخزين أي كلمات مرور أو مفاتيح برمجية.',
      strictIsolationBadge: 'قاعدة توضيحية — عرض محلي',
      crossAppDenied: 'الوصول المتبادل بين التطبيقات مرفوض افتراضياً',
      emptyTitle: 'لا توجد عناصر مطابقة لمعايير التصفية الحالية',
      emptyAction: 'إعادة ضبط التصفية',
      loadingPreview: 'معاينة حالة التحميل',
      simulateError: 'اختبار حالة الخطأ',
      clearError: 'استعادة العرض',
      simulatedErrorTitle: 'خطأ محاكى في عقد الواجهة',
      simulatedErrorBody:
        'عرض لمعالجة الأخطاء: أوقفت النواة الطلب المحلي مع الحفاظ الكامل على عزل التطبيقات.',
      apiConnectionErrorTitle: 'تعذر الاتصال بنواة NEXORA',
      retry: 'إعادة المحاولة',
      coreContextTitle: 'سياق النواة الموثّق',
      coreContextContract: 'العقد',
      coreContextIdentity: 'الهوية',
      coreContextRegistered: 'مسجلة ونشطة',
      coreContextUnregistered: 'غير مهيأة في النواة',
      coreContextInactive: 'مسجلة لكنها غير نشطة',
      coreContextApplications: 'التطبيقات المصرح بها',
      coreContextNoApplications: 'لا توجد عضويات نشطة',
      coreContextModuleCount: 'وحدات',
      coreContextUnavailable: 'سياق النواة غير متاح',
      apiSnapshotUnavailableTitle: 'وضع API يقتصر على السياق الموثّق',
      apiSnapshotUnavailable: 'لا يوفر الخادم بعد لقطة البيانات الكاملة للوحة التحكم. السياق الموثق والسجل المحدود المعروضان أعلاه مصدرهما الواجهة البرمجية. تظل الأقسام الأخرى غير متاحة في وضع API ولا يتم استبدالها ببيانات تجريبية.',
      coreRegistryTitle: 'سجل CORE المصرح به (بيانات الخادم)',
      coreRegistryUnavailable: 'سجل CORE غير متاح',
      coreRegistryNoApplications: 'لا توجد تطبيقات تملك صلاحية قراءة السجل.',
      coreRegistryModuleCount: 'وحدات مصرح بها',
      coreRegistryLoading: 'جارٍ تحميل سجل الخادم…',
      active: 'مفعّل',
      inactive: 'معطّل',
    },
    dashboard: {
      title: 'لوحة التحكم المركزية',
      subtitle:
        'عرض تجريبي محلي: لا تمثل هذه المؤشرات الحالة التشغيلية الفعلية للخادم.',
      kpiApps: 'التطبيقات المسجلة',
      kpiAppsMeta: 'نطاقات منطقية مستقلة',
      kpiModules: 'الوحدات المسجلة',
      kpiModulesMeta: 'مكونات مرتبطة بالعقود',
      kpiIntegrations: 'التكاملات المهيأة',
      kpiIntegrationsMeta: 'مواصفات محلية بدون مفاتيح API',
      kpiKernelHealth: 'الحالة العامة للنواة',
      kpiKernelHealthValue: 'غير مُقيّمة (تجريبي)',
      kpiKernelHealthMeta: 'لم يتم التحقق من الخادم أثناء التشغيل',
      isolationTitle: 'هيكلة العزل لكل تطبيق',
      isolationSubtitle:
        'المساحات والقواعد المعروضة افتراضية؛ وهي توضح النموذج المستهدف ولا تثبت العزل الفعلي أثناء التشغيل.',
      recentActivityTitle: 'النشاط الأخير (تجريبي)',
      alertsTitle: 'تنبيهات النظام التجريبية',
      acknowledge: 'تأكيد الاطلاع',
      acknowledged: 'تم الاطلاع',
      viewAllAudit: 'فتح سجل التدقيق الكامل',
      registerAppCta: 'تسجيل تطبيق جديد',
    },
    applications: {
      title: 'سجل التطبيقات',
      subtitle:
        'دليل التطبيقات المستقلة المدارة عبر NEXORA CORE، مع قابلية إضافة تطبيقات مستقبلية دون إعادة بناء النواة.',
      registerBtn: 'تطبيق جديد',
      appIdLabel: 'المعرّف الفريد',
      domainLabel: 'المجال الوظيفي',
      ownerLabel: 'الوحدة المسؤولة',
      isolationLabel: 'سياسة العزل',
      crossAppLabel: 'القراءة المتبادلة',
      contractVersionLabel: 'عقد الواجهة',
      modulesCountLabel: 'الوحدات',
      integrationsCountLabel: 'التكاملات',
      formTitle: 'تسجيل مساحة تطبيق جديدة',
      codeField: 'رمز التطبيق',
      codeHint: 'من 3 إلى 16 حرفاً لاتينياً كبيراً (مثال: FINIZY)',
      nameField: 'الاسم المعروض',
      domainField: 'المجال التخصصي',
      ownerField: 'الجهة المسؤولة (تجريبي)',
      descField: 'وصف مختصر',
      isolationNote:
        'يُنشأ كل تطبيق جديد بسياسة منع القراءة المتبادلة وبنطاق منطقي مستقل تماماً.',
    },
    modules: {
      title: 'سجل الوحدات',
      subtitle:
        'قدرات معيارية مرتبطة بالنواة أو معزولة حصرياً داخل نطاق تطبيق محدد.',
      registerBtn: 'وحدة جديدة',
      moduleKey: 'مفتاح الوحدة',
      category: 'التصنيف',
      version: 'الإصدار',
      boundary: 'الحدود المنطقية',
      endpoint: 'مسار العقد',
      formTitle: 'تسجيل وحدة برمجية في السجل',
      keyHint: 'صيغة مقطعية بأحرف صغيرة (مثال: beautizy.loyalty.core)',
      versionHint: 'إصدار دلالي (مثال: 0.1.0)',
    },
    integrations: {
      title: 'سجل التكاملات',
      subtitle:
        'عقود واجهات محلية ومخططات خطافات الويب ومواصفات الأحداث المهيأة للتكاملات المستقبلية.',
      registerBtn: 'عقد جديد',
      protocol: 'البروتوكول',
      scope: 'النطاق المنطقي',
      endpointPattern: 'نقطة العقد',
      authMode: 'حماية النموذج',
      inspectContract: 'عرض العقد',
      contractPreviewTitle: 'مواصفة العقد بصيغة JSON',
      futureEndpointsTitle: 'عقود واجهات مهيأة للخادم المستقل المستقبلي',
      futureEndpointsSubtitle:
        'واجهات TypeScript مفصولة تتيح استبدال المحول المحلي بخادم حقيقي لاحقاً دون تعديل الواجهة.',
      formTitle: 'إضافة عقد تكامل تجريبي',
    },
    users: {
      title: 'إدارة المستخدمين',
      subtitle:
        'دليل تجريبي معزول حسب كل تطبيق. لا توجد أي حسابات إدارية حقيقية.',
      addBtn: 'إضافة ملف تجريبي',
      apiSubtitle: 'الهويات والعضويات الفعلية التي تعرضها CORE. لا يتم إنشاء الحسابات أو تعديلها.',
      selectApplication: 'التطبيق المصرح به',
      selectApplicationPlaceholder: 'اختر تطبيقاً',
      chooseApplication: 'اختر تطبيقاً لعرض العضويات.',
      noApplications: 'لا توجد تطبيقات مصرح بها.',
      noUsers: 'لا توجد هويات مرتبطة بهذا التطبيق.',
      loading: 'جارٍ تحميل الهويات…',
      accessDenied: 'تم رفض الوصول: يلزم إذن users:read.',
      subject: 'معرّف OIDC',
      identityStatus: 'حالة الهوية',
      membershipStatus: 'حالة العضوية',
      assignedRoles: 'الأدوار المسندة',
            warningBanner:
        'بيانات تجريبية فقط: لا توجد كلمات مرور أو عناوين بريد حقيقية أو جلسات دخول فعلية.',
      displayName: 'الاسم المعروض',
      handle: 'المعرّف التجريبي',
      role: 'الدور المخصص',
      note: 'ملاحظة النطاق',
      formTitle: 'إنشاء ملف مستخدم تجريبي',
      handleHint: 'معرّف تقني بدون الرمز @ (مثال: demo.beautizy.guest)',
    },
    roles: {
      title: 'الأدوار والصلاحيات',
      subtitle:
        'نموذج حوكمة RBAC يوضح إغلاق الوصول المتبادل بين التطبيقات افتراضياً.',
      apiSubtitle: 'الأدوار المسندة فعلياً والصلاحيات المسجلة لتطبيق واحد. عرض للقراءة فقط.',
      selectApplication: 'التطبيق المصرح به',
      selectApplicationPlaceholder: 'اختر تطبيقاً',
      chooseApplication: 'اختر تطبيقاً لعرض أدواره.',
      noApplications: 'لا توجد تطبيقات مصرح بها.',
      noRoles: 'لا توجد أدوار مسندة لأعضاء نشطين في هذا التطبيق.',
      loading: 'جارٍ تحميل الأدوار والصلاحيات…',
      accessDenied: 'تم رفض الوصول: يلزم إذن roles:read.',
      systemRole: 'دور نظام',
      customRole: 'دور مخصص',
      permissionsList: 'الصلاحيات الفعلية للدور',
            mockupNotice:
        'نموذج استعراضي فقط — مصفوفة صلاحيات توضيحية بدون محرك مصادقة فعلي.',
      scopeLabel: 'النطاق',
      isolationRuleLabel: 'قاعدة العزل',
      resourceCol: 'المورد المنطقي',
      readCol: 'قراءة',
      writeCol: 'كتابة',
      exportCol: 'تصدير',
      crossAppCol: 'بين التطبيقات',
      allowed: 'مسموح',
      denied: 'مرفوض',
    },
    audit: {
      title: 'سجل التدقيق',
      subtitle:
        'سجل محلي لأحداث تجريبية يتتبع فحوصات العزل وعمليات النموذج الأولي.',
      timestamp: 'الطابع الزمني',
      actor: 'الفاعل التجريبي',
      action: 'الإجراء',
      resource: 'المورد',
      severity: 'المستوى',
      summary: 'الملخص',
      allSeverities: 'جميع المستويات',
      apiSubtitle: 'أحداث فعلية مقدمة من واجهة CORE ومحصورة بتطبيق مصرح به.',
      selectApplication: 'التطبيق المصرح به',
      selectApplicationPlaceholder: 'اختر تطبيقاً',
      chooseApplication: 'اختر تطبيقاً لتحميل سجل التدقيق الخاص به.',
      noApplications: 'لا توجد تطبيقات مصرح بها في السجل.',
      noEvents: 'لا توجد أحداث تدقيق لهذا التطبيق.',
      loading: 'جارٍ تحميل أحداث التدقيق…',
      accessDenied: 'تم رفض الوصول: يلزم إذن audit:read لهذا التطبيق.',
      outcome: 'النتيجة',
      requestId: 'معرّف الطلب',
    },
    settings: {
      title: 'الإعدادات العامة',
      subtitle:
        'إعدادات اللغة (الفرنسية / العربية / الإنجليزية)، اتجاه العرض، التصدير، وإعادة الضبط المحلي.',
      languageTitle: 'لغة الواجهة واتجاه العرض',
      languageDesc:
        'تبديل فوري للنصوص واتجاه الصفحة من اليمين إلى اليسار أو العكس عبر كامل النواة.',
      directionLabel: 'الاتجاه النشط',
      isolationTitle: 'سياسة العزل الافتراضية',
      isolationDesc:
        'تضمن عدم قدرة أي تطبيق على الاطلاع على بيانات تطبيق آخر في هذا الإصدار.',
      isolationToggleLabel: 'عزل صارم بين التطبيقات',
      isolationLockedHint:
        'مقفل على الوضع النشط في NEXORA CORE v0.1.0 لضمان الفصل المنطقي.',
      contractModeTitle: 'التحقق من العقود المحلية',
      contractModeDesc: 'يضبط صرامة التحقق من المدخلات والمخططات في الوضع التجريبي.',
      exportTitle: 'التصدير وسهولة الصيانة',
      exportDesc:
        'تنزيل نسخة JSON كاملة من السجل المحلي لأغراض التوثيق أو الربط البرمجي المستقبلي.',
      resetTitle: 'إعادة ضبط البيانات التجريبية',
      resetDesc:
        'استعادة التطبيقات الأساسية (BEAUTIZY و MEDIZY و ILMIZY) وحذف الإضافات المحلية.',
      resetConfirm: 'استعادة البيانات التجريبية',
      resetSuccess: 'تمت استعادة البيانات التجريبية بنجاح.',
      testStatesTitle: 'أدوات اختبار مرونة الواجهة',
      testStatesDesc: 'أدوات تحقق بصرية لمعاينة حالات التحميل والأخطاء.',
    },
    errors: {
      INVALID_APP_CODE: 'يجب أن يتكون الرمز من 3 إلى 16 حرفاً لاتينياً كبيراً أو رقماً.',
      INVALID_APP_NAME: 'يجب أن يتراوح اسم التطبيق بين 2 و 40 حرفاً.',
      INVALID_APP_DOMAIN: 'يرجى إدخال مجال وظيفي صالح (3 إلى 60 حرفاً).',
      INVALID_OWNER_UNIT: 'يرجى تحديد الجهة المسؤولة (2 إلى 60 حرفاً).',
      DUPLICATE_APP_CODE: 'يوجد تطبيق مسجل مسبقاً بهذا الرمز أو النطاق.',
      INVALID_MODULE_KEY: 'مفتاح غير صالح: استخدم صيغة مقطعية بأحرف صغيرة (مثال: app.module.name).',
      INVALID_MODULE_NAME: 'يجب أن يتراوح اسم الوحدة بين 3 و 50 حرفاً.',
      INVALID_SEMVER: 'يجب أن يتبع الإصدار الصيغة الدلالية X.Y.Z (مثال: 0.1.0).',
      DUPLICATE_MODULE_KEY: 'توجد وحدة مسجلة مسبقاً بهذا المفتاح.',
      INVALID_INTEGRATION_NAME: 'يجب أن يتراوح اسم العقد بين 3 و 60 حرفاً.',
      INVALID_TARGET_SCOPE: 'نطاق غير صالح (4 إلى 50 حرفاً أو نقطة).',
      INVALID_ENDPOINT_PATTERN: 'يرجى إدخال نمط صالح لنقطة العقد.',
      CREDENTIALS_FORBIDDEN_IN_DEMO:
        'أمان v0.1: يُمنع إدخال أي مفاتيح API أو كلمات مرور أو رموز سرية.',
      INVALID_DISPLAY_NAME: 'يجب أن يتراوح الاسم المعروض بين 3 و 50 حرفاً.',
      INVALID_HANDLE: 'معرّف غير صالح: 4 إلى 36 حرفاً بدون مسافات.',
      NO_REAL_EMAIL_IN_DEMO: 'يُمنع استخدام عناوين بريد إلكتروني حقيقية في وضع العرض.',
      DUPLICATE_HANDLE: 'هذا المعرّف التجريبي مسجل مسبقاً في الدليل.',
      STRICT_ISOLATION_LOCKED_V01:
        'لا يمكن تعطيل العزل الصارم في الإصدار NEXORA CORE v0.1.0.',
      AUTHENTICATION_REQUIRED: 'يلزم تسجيل الدخول للوصول إلى الخادم.',
      SESSION_EXPIRED: 'انتهت الجلسة. يرجى تسجيل الدخول مجدداً عبر مزود الهوية.',
      PERMISSION_DENIED: 'لا يملك حسابك الصلاحيات المطلوبة.',
      SERVICE_UNAVAILABLE: 'خدمة API غير متاحة أو لم يتم إعدادها.',
      NETWORK_ERROR: 'تعذر الاتصال بخادم NEXORA CORE.',
      SERVER_ERROR: 'حدث خطأ غير متوقع في الخادم.',
      NOT_IMPLEMENTED: 'هذه العملية غير متاحة على الخادم حتى الآن.',
      UNKNOWN_APPLICATION: 'تعذر العثور على التطبيق المحدد.',
    },
  },
};
