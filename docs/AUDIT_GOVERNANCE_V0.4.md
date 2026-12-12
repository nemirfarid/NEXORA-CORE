# NEXORA CORE — Audit et gouvernance v0.4

## Événements journalisés

Le registre CORE écrit un événement serveur dans la même transaction que chaque création, modification ou suppression de module :

- `module.created`
- `module.updated`
- `module.deleted`

Chaque événement contient l'identité vérifiée (issuer + subject), l'application, l'action, le type et l'identifiant de ressource, le résultat, l'horodatage et un identifiant de requête optionnel.

## Protection contre la falsification

- Le dépôt applicatif ne fournit aucune méthode de modification ou suppression des événements.
- Des triggers SQLite bloquent UPDATE et DELETE.
- PostgreSQL utilise un trigger bloquant UPDATE et DELETE, y compris pour le propriétaire de table.
- PostgreSQL RLS isole les événements par application.
- CI vérifie le refus d'un INSERT avec un périmètre falsifié, ainsi que le blocage UPDATE/DELETE même via le rôle propriétaire.
- La migration applique une contrainte de résultat et des index pour l'application et la date.
- Les écritures d'audit des opérations réussies sont exécutées dans la transaction de registre et sous le périmètre d'application autorisé.

## Minimisation et caviardage

Les métadonnées d'audit utilisent une liste blanche : `module_key`, `changed_fields`, `reason_code`, `approval_reference`. Les autres clés sont écartées, notamment les jetons, mots de passe, en-têtes d'autorisation et charges utiles arbitraires. Les valeurs métier complètes ne sont jamais copiées dans l'événement.

## Atomicité

Les événements de succès sont insérés dans la même transaction que l'opération du registre. Si l'opération métier échoue ou est annulée, l'événement est également annulé.

## Limites et état des contrôles

- Les routes HTTP authentifiées de gestion du registre sont exposées sous `/api/v1/applications/{application_slug}/modules` : liste, lecture, création, modification et suppression. Elles exigent OIDC et les permissions propres à l'application.
- Les tests HTTP vérifient notamment qu'une révocation de membership prend effet sur la requête suivante.
- Les refus d'autorisation ne sont pas persistés dans `audit_events`. Aucun contournement RLS ni privilège d'écriture global n'est utilisé pour les enregistrer. Une télémétrie de refus inter-périmètres nécessiterait un canal de sécurité séparé, conçu et contrôlé explicitement.
- Le checkpoint GitHub Actions #48828782491 a validé 53 tests backend, les migrations PostgreSQL et le provisionnement du rôle applicatif restreint ; le contrôle TypeScript et le build Vite frontend ont également réussi.
- Le workflow de sécurité #48828782531 a réussi les trois contrôles : `pip-audit`, `npm audit` et Gitleaks sur l'historique complet (les deux faux positifs documentaires ont été limités à leurs commits historiques exacts).
- Les opérations à fort impact (élévation de privilèges, export massif, transfert de propriété, suppression globale) ne sont pas disponibles. Un mécanisme d'approbation humaine devra être ajouté avant leur activation.
- La conservation, la rotation, l'export sécurisé et la surveillance des journaux relèvent encore de la préparation à la production.


## Lecture HTTP de l'audit CORE v1

Le backend expose désormais `GET /api/v1/core/audit-events?application_slug={slug}&limit={n}` en lecture seule. L'appel exige une authentification OIDC et la permission RBAC explicite `audit:read` dans l'application demandée. La limite est bornée entre 1 et 100, les événements sont triés du plus récent au plus ancien, et PostgreSQL applique le périmètre transactionnel RLS avant la lecture. La réponse exclut l'issuer de l'acteur et toute donnée métier non présente dans les métadonnées d'audit autorisées. Aucun accès global ou contournement RLS n'est ajouté.

Tests HTTP ajoutés : isolation entre BEAUTIZY et MEDIZY, refus sans permission, authentification obligatoire, plafond de pagination et vérification de la réponse minimisée. La permission `audit:read` doit être attribuée par un processus d'administration de confiance existant ; aucune route d'auto-attribution n'est créée.
