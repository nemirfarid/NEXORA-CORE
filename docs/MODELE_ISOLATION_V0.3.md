# NEXORA CORE — Modèle d'isolation v0.3

## Périmètre

Cette preuve d'isolation porte uniquement sur le registre de modules détenu par NEXORA CORE. Elle ne stocke pas les dossiers métier, données clients, données médicales ou données scolaires de BEAUTIZY, MEDIZY ou ILMIZY.

## Règles de résolution du périmètre

1. Une opération reçoit un Principal issu d'un jeton OIDC vérifié et un slug d'application demandé.
2. Le serveur vérifie une permission explicite : identité active, adhésion active à l'application active, rôle attribué à cette adhésion et permission liée au rôle.
3. L'identifiant interne de l'application est résolu côté serveur à partir du slug autorisé. Le client ne fournit jamais un application_id faisant autorité.
4. Chaque lecture/écriture de module inclut simultanément le module_id et l'application_id dérivé.
5. Une ressource appartenant à une autre application est introuvable dans le périmètre demandé, même si son identifiant est connu.
6. Aucun rôle ou administrateur par défaut n'est créé.

## Implémentation

- Permission de lecture : `registry:read`.
- Permission de gestion : `registry:manage`.
- Repository : `backend/app/repositories/application_modules.py`.
- Évaluateur commun : `backend/app/auth/authorization.py`.
- Table : `application_modules`, migration `0003_app_modules`.
- La configuration JSON est réservée aux métadonnées non sensibles du registre. Aucun secret ou contenu métier ne doit y être stocké.
- PostgreSQL RLS est activé et forcé sur `application_modules` et `audit_events`. Les policies comparent `application_id` au paramètre transaction-local `app.current_application_id`.
- Le repository ne définit ce paramètre qu'après vérification de la permission, et le paramètre expire à la fin de la transaction.

## Tests négatifs présents

- Liste limitée aux modules de l'application autorisée.
- Lecture d'un module d'une autre application refusée même avec son identifiant exact.
- Création refusée dans une application sans permission.
- Modification et suppression inter-applications refusées.
- Désactivation d'une identité retire ses permissions.
- Une adhésion BEAUTIZY ne confère pas de droit MEDIZY.
- La révocation d'une permission, d'une attribution de rôle, d'une adhésion, d'une identité ou la désactivation de l'application est prise en compte immédiatement par l'évaluation suivante.
- Le test HTTP confirme qu'une adhésion désactivée entraîne un 403 à la requête suivante.
- Les routes d'administration des rôles, adhésions et associations rôle-permission ne sont pas exposées ; un test HTTP de non-régression protège cette limite.
- Avec un rôle PostgreSQL restreint et non propriétaire, la lecture directe sans scope ne retourne aucune ligne.
- La portée transactionnelle PostgreSQL est remise à zéro après commit.

## Limites avant validation de production

- Les routes HTTP CRUD authentifiées du registre sont exposées sous `/api/v1/applications/{application_slug}/modules`, avec périmètre d'application résolu côté serveur.
- Cette politique RLS couvre uniquement le registre de modules ; chaque future table app-owned doit être examinée séparément.
- Les tests d'export/import, concurrence, restauration et contrôle indépendant restent à réaliser.
- Aucune donnée réelle des trois applications n'est utilisée dans les tests.
