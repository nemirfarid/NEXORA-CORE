# NEXORA CORE — Modèle d'isolation v0.3

## Périmètre

Cette preuve d'isolation porte uniquement sur le registre de modules détenu par NEXORA CORE. Elle ne stocke pas les dossiers métier, données clients, données médicales ou données scolaires de BEAUTIZY, MEDIZY ou ILMIZY.

## Règles de résolution du périmètre

1. Une opération reçoit un Principal issu d'un jeton OIDC vérifié et un slug d'application demandé.
2. Le serveur vérifie une permission explicite dans la base : identité active, adhésion active à l'application active, rôle attribué à cette adhésion et permission liée au rôle.
3. L'identifiant interne de l'application est résolu côté serveur à partir du slug autorisé. Le client ne fournit jamais un application_id à utiliser comme autorité.
4. Chaque lecture/écriture de module inclut simultanément le module_id et l'application_id dérivé.
5. Une ressource appartenant à une autre application est introuvable dans le périmètre demandé, même si son identifiant est connu.
6. Aucun rôle ou administrateur par défaut n'est créé.

## Implémentation

- Permission de lecture : `registry:read`.
- Permission de gestion : `registry:manage`.
- Repository : `backend/app/repositories/application_modules.py`.
- Évaluateur commun : `backend/app/auth/authorization.py`.
- Table : `application_modules`, migration `0003_app_modules`.
- La configuration JSON de cette table est réservée aux métadonnées non sensibles du registre. Aucun secret ou contenu métier ne doit y être stocké.

## Tests négatifs présents

- Liste limitée aux modules de l'application autorisée.
- Lecture d'un module d'une autre application refusée même avec son identifiant exact.
- Création refusée dans une application sans permission.
- Modification inter-applications refusée.
- Désactivation d'une identité retire ses permissions.
- Une adhésion BEAUTIZY ne confère pas de droit MEDIZY.

## Limites avant validation de production

- Aucun endpoint HTTP CRUD de registre n'est encore exposé.
- Le repository doit être réutilisé comme modèle obligatoire pour les futurs repositories applicatifs.
- Les politiques PostgreSQL RLS, tests de concurrence et scénarios export/import restent à réaliser.
- Aucune donnée réelle des trois applications n'est utilisée dans les tests.
