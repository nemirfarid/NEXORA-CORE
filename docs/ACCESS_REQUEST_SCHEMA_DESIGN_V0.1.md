# NEXORA CORE — Schéma de persistance des demandes d'accès v0.1

Statut : conception technique uniquement. Aucune migration, table ou route n'est créée par ce document.

## 1. Résultat de l'inspection du modèle ORM

Le modèle actuel confirme :
- `Identity` est identifié par le couple unique `issuer + subject`.
- `Membership` est unique par `identity_id + application_id`.
- `Role.code` est globalement unique ; le modèle ne relie pas un rôle à une application.
- `MembershipRole` associe directement un rôle à une membership.
- `AuditEvent` est lié à une application et son historique est protégé contre UPDATE/DELETE par les mécanismes existants.

Conséquence importante : le modèle ne permet pas encore d'exprimer ni de vérifier qu'un rôle est éligible pour une application donnée. Il serait incorrect de considérer qu'un simple `role_id` fourni par le client est autorisé pour toute application. La migration de workflow ne doit donc pas précéder une décision sur le catalogue de rôles et son périmètre.

## 2. Modèle cible proposé

### 2.1 `access_requests`

Une ligne représente une demande unique, ciblant une identité déjà vérifiée par le fournisseur d'identité retenu et un rôle existant explicitement éligible pour l'application.

Colonnes proposées :
- `id` : UUID, clé primaire.
- `application_id` : FK vers `applications.id`, suppression RESTRICT.
- `target_identity_id` : FK vers `identities.id`, suppression RESTRICT.
- `requested_role_id` : FK vers `roles.id`, suppression RESTRICT.
- `requested_by_identity_id` : FK vers `identities.id`, suppression RESTRICT.
- `status` : chaîne contrainte : `pending`, `approved`, `rejected`, `cancelled`, `provisioned`, `expired`, `revoked`.
- `justification` : texte borné, sans secret ni données sensibles superflues.
- `decision_by_identity_id`, `decision_reason`, `decided_at` : décision humaine.
- `provisioned_by_identity_id`, `provisioned_at` : exécution séparée de l'approbation.
- `revoked_by_identity_id`, `revocation_reason`, `revoked_at` : révocation.
- `expires_at` : expiration calculée côté serveur.
- `request_id` : corrélation technique.
- `idempotency_key` : clé opaque bornée.
- `version` : entier de concurrence optimiste.
- `created_at`, `updated_at` : timestamps UTC serveur.

Les identifiants d'acteurs sont des FK vers les identités internes résolues à partir du principal authentifié. Aucun champ `issuer`, `subject`, `actor_id`, `application_id` ou `role_id` fourni par le navigateur ne doit être considéré comme une preuve d'autorisation.

### 2.2 `access_request_events`

Journal métier append-only dédié au workflow :
- `id`, `access_request_id`, `application_id`.
- `event_type` : submitted, approved, rejected, cancelled, provisioned, expired, revoked.
- `actor_identity_id` nullable uniquement pour une tâche système explicitement identifiée.
- `from_status`, `to_status`.
- `reason` borné et assaini.
- `request_id`, `occurred_at` générés côté serveur.
- `metadata_json` allowlistée, sans tokens, claims complets ou secrets.

Aucune route de modification/suppression d'événement ne sera exposée. Les triggers append-only PostgreSQL et SQLite devront être alignés sur les mécanismes d'audit existants. La table de workflow ne remplace pas `audit_events` : les deux journaux ont des finalités distinctes et leur écriture doit être atomique lors d'une transition sensible.

## 3. Éligibilité des rôles : prérequis bloquant

Le schéma actuel a un catalogue de rôles global. Avant la migration, choisir et documenter l'une des options :
1. table `application_roles(application_id, role_id, is_assignable, risk_level)`, avec unicité du couple et FK restrictives ;
2. catalogue de rôles global volontairement partagé, avec une allowlist explicite et versionnée par application.

La première option donne un périmètre explicite et permet de classer les rôles. Elle est recommandée pour la suite, mais ne doit pas être ajoutée sans revue des rôles déjà utilisés et de leur compatibilité. Les rôles privilégiés doivent exiger une double séparation approbateur/exécutant et une politique de quorum définie.

## 4. Contraintes et index à implémenter après décision

- CHECK strict sur les états et cohérence des colonnes de décision/exécution/révocation.
- FK `ON DELETE RESTRICT` pour préserver l'historique ; aucune suppression en cascade d'une demande ou de ses événements.
- index sur (application_id, status, created_at), (target_identity_id, created_at), (requested_by_identity_id, created_at).
- unicité d'idempotence dans le scope application + demandeur + clé, avec politique explicite de rétention.
- index unique partiel éventuel pour empêcher plusieurs demandes pending identiques ; définir précisément si une demande rejetée peut être renouvelée.
- verrouillage de ligne ou contrôle `version` pour empêcher les doubles décisions concurrentes.
- timestamps avec timezone, UTC serveur.
- taille maximale des motifs et métadonnées ; aucune donnée de santé, financière ou business issue des applications.

## 5. RLS et transactions

Ne pas copier aveuglément la politique RLS de `application_modules`. Définir les opérations autorisées par acteur : demandeur (ses demandes), approbateur (demandes de son périmètre), exécuteur (demandes approuvées à provisionner), auditeur (lecture bornée). Le contexte d'application doit être transaction-local et dérivé après authentification et autorisation.

Chaque transition doit, dans une transaction unique :
1. verrouiller la demande et relire son état courant ;
2. revalider application, identités, membership, habilitation et rôle éligible ;
3. vérifier la séparation des responsabilités et le motif ;
4. appliquer une seule transition autorisée ;
5. créer l'événement append-only ;
6. créer ou retirer le grant correspondant si et seulement si l'opération est provisionnement/révocation ;
7. écrire l'audit de sécurité/métier requis ;
8. commit uniquement si toutes les écritures réussissent.

Toute erreur d'audit, de contrôle ou d'affectation provoque rollback complet. Les refus d'accès ne doivent pas contourner la RLS pour être journalisés.

## 6. Matrice des responsabilités

| Acteur | Soumettre | Décider | Provisionner | Révoquer |
|---|---:|---:|---:|---:|
| Demandeur | Oui, pour soi | Non | Non | Non |
| Approbateur habilité | Selon politique | Oui, hors demande personnelle | Non pour rôle sensible | Selon habilitation séparée |
| Exécuteur habilité | Non | Non | Oui, après approbation valide | Selon habilitation séparée |
| Auditeur | Non | Non | Non | Non |

Cette matrice est une base de séparation des tâches, pas une politique de production. Les permissions correspondantes ne sont ni créées ni accordées dans ce lot.

## 7. Tests obligatoires avant toute API d'écriture

- migrations SQLite et PostgreSQL, downgrade sûr et vérification de parité ORM ;
- FK restrictives et conservation de l'historique ;
- RLS avec rôle PostgreSQL non propriétaire ;
- isolation inter-application et IDOR ;
- sujet cible non vérifié ou identité inactive ;
- rôle absent du catalogue d'éligibilité ou désactivé ;
- auto-approbation et auto-provisionnement ;
- demandeur, approbateur et exécuteur identiques selon chaque niveau de risque ;
- approbations concurrentes, version obsolète et idempotence ;
- provisionnement après expiration, révocation ou désactivation ;
- atomicité transition + grant + événement + audit, y compris panne au milieu ;
- refus effectif à la requête suivante après révocation ;
- impossibilité UPDATE/DELETE du journal ;
- impossibilité d'effacer l'historique via suppression d'identité, rôle ou application.

## 8. Décisions nécessaires avant migration

La migration ne peut pas être considérée prête tant que les décisions suivantes ne sont pas formalisées :
- fournisseur OIDC retenu et méthode fiable de résolution de l'identité interne ;
- catalogue de rôles global ou affectation explicite des rôles aux applications ;
- classification des rôles standards et privilégiés ;
- identité et permission d'approbateur, méthode d'attribution indépendante et récupération d'urgence ;
- règle de séparation demandeur/approbateur/exécuteur et éventuel quorum ;
- durée de validité des demandes et politique de renouvellement ;
- rétention légale et opérationnelle des demandes et événements.

## 9. Décision de ce lot

La conception confirme un blocage concret : l'absence de relation rôle-application et de politique d'approbation. Le prochain travail sûr est une revue du catalogue des rôles existants et une décision de gouvernance, pas l'exposition d'un endpoint write. Aucun code runtime, migration, permission ou grant n'est ajouté ici.
