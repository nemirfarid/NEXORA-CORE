# NEXORA CORE — Gouvernance des demandes d'accès et des identités v0.1

Statut : cadrage de sécurité proposé. Ce document ne constitue ni une autorisation de production ni une implémentation d'administration.

## 1. Constat sur le modèle existant

Le schéma actuel fournit déjà :
- `Identity` avec unicité du couple issuer/subject et un indicateur actif ;
- `Membership` unique par identité et application, avec un indicateur actif ;
- `Role`, `Permission`, `MembershipRole` et `RolePermission` pour les affectations ;
- `AuditEvent` append-only, lié à une application, un acteur, une action, une ressource, un résultat et un request ID.

Les API Users/Roles sont en lecture seule. Le schéma ne contient pas de dossier de demande d'accès, de décision d'approbation, d'identité d'approbateur, de motif de décision, d'historique de révocation ou de lien idempotent entre demande et affectation. Les booléens actifs ne constituent pas un workflow de gouvernance. Aucune route d'écriture d'identité, membership, rôle ou grant ne doit être ajoutée sur la seule base du modèle actuel.

## 2. Objectifs et limites

Objectifs :
- formaliser une demande d'accès par application et par sujet externe vérifié ;
- séparer demandeur, approbateur et exécutant lorsque le niveau de risque l'exige ;
- autoriser uniquement des rôles existants et explicitement éligibles ;
- rendre chaque décision et changement traçable ;
- révoquer rapidement l'accès sans effacer l'historique.

Hors périmètre tant que les prérequis ne sont pas satisfaits :
- choix ou configuration d'un fournisseur OIDC ;
- création d'identités à partir d'un subject fourni par le navigateur ;
- création/modification de rôles ou permissions via l'API de demandes ;
- attribution automatique d'un rôle privilégié ;
- comptes de secours, super-administrateur implicite, déploiement ou données réelles.

## 3. Cycle de vie proposé

États terminaux et transitions autorisées :
- `pending` → `approved` : décision d'un approbateur autorisé, distinct du demandeur ;
- `pending` → `rejected` : décision motivée d'un approbateur autorisé ;
- `pending` → `cancelled` : annulation par le demandeur avant décision, ou par un administrateur indépendant selon une politique future ;
- `approved` → `provisioned` : exécution contrôlée après revalidation des préconditions ;
- `provisioned` → `revoked` : révocation explicite et auditée ;
- toute demande expirée peut devenir `expired` via une tâche serveur fiable, non via une date fournie par le client.

Une demande approuvée n'est pas une affectation : l'exécution doit revalider l'application, l'identité externe, le rôle, l'état de l'approbation et les autorisations courantes dans la même transaction que l'affectation. Une demande rejetée, annulée, expirée ou révoquée ne peut pas être réutilisée.

## 4. Invariants de sécurité obligatoires

1. **Authentification** : acteur authentifié par un IdP sélectionné et configuré ; aucun issuer/subject d'acteur accepté depuis le corps de requête.
2. **Scope** : application résolue côté serveur depuis un slug validé ; toutes les lectures/écritures et décisions sont liées à cette application.
3. **Pas d'auto-approbation** : demandeur et approbateur sont des identités distinctes ; les comparaisons portent sur l'identité canonique (issuer + subject), pas sur un nom d'affichage.
4. **Séparation des tâches** : l'approbateur ne peut pas être le demandeur ; pour rôles privilégiés, l'approbation et l'exécution sont deux actes distincts et les deux acteurs doivent être distincts du demandeur.
5. **Moindre privilège** : uniquement des rôles préexistants, autorisés pour l'application ; aucune permission libre, code de rôle arbitraire ou wildcard transmis par le client.
6. **Aucune auto-élévation** : une personne ne peut ni s'accorder un rôle, ni approuver une demande qui lui attribue un privilège, ni modifier ses propres capacités d'approbation.
7. **Pas de privilège implicite** : aucun rôle ADMIN par défaut, aucun fallback permissif, aucune permission d'approbation accordée automatiquement.
8. **Revalidation** : au moment de la décision et de l'exécution, vérifier identité active, membership, application active, rôle éligible, approbateur actif et permissions actuelles.
9. **Atomicité** : transition d'état, affectation/révocation et événement d'audit sont atomiques ; verrouillage/contrôle de version évite les décisions concurrentes.
10. **Idempotence** : clé d'idempotence unique par opération et application ; une répétition retourne le résultat existant sans créer de doublon ni rejouer un grant.
11. **Traçabilité** : demandeur, approbateur, exécutant, timestamps serveur, motif, request ID, ancien/nouvel état, rôle et résultat sont journalisés sans jeton, secret ou donnée personnelle superflue.
12. **Fail closed** : absence d'IdP, d'approbateur autorisé, de politique, de rôle éligible ou d'audit fiable = refus.
13. **Révocation** : désactiver l'affectation/membership ou retirer le grant ciblé de façon contrôlée ; l'autorisation effective doit être refusée à la requête suivante selon les tests de révocation existants.
14. **Protection des derniers administrateurs** : une politique future doit empêcher la révocation du dernier approbateur opérationnel sans procédure de récupération indépendante et auditée.

## 5. Modèle de données à concevoir avant les routes

Table proposée `access_requests` (migration non créée dans ce lot) :
- id UUID ;
- application_id FK ;
- target_identity_id FK vers une identité déjà vérifiée par l'IdP (pas de subject libre) ;
- requested_role_id FK vers un rôle existant ;
- requested_by_identity_id FK ;
- status avec CHECK sur l'énumération définie ;
- justification courte et bornée ;
- decision_by_identity_id nullable ;
- decision_reason nullable ;
- decided_at, expires_at ;
- provisioned_by_identity_id et provisioned_at ;
- revoked_by_identity_id, revoked_at, revocation_reason ;
- request_id/correlation_id, idempotency_key et version ;
- created_at/updated_at générés côté serveur.

Contraintes à définir :
- unicité de la clé d'idempotence dans le scope approprié ;
- FK et index application/status/target ;
- cohérence des colonnes avec l'état ;
- transitions validées côté service et transactionnellement ;
- interdiction des suppressions physiques des demandes décidées ;
- ne pas ajouter une RLS permissive : établir une politique dédiée et la tester avec le rôle PostgreSQL restreint.

La cible peut nécessiter une table d'événements de workflow append-only dédiée. Ne pas surcharger `AuditEvent` ni élargir son accès RLS sans revue. Le schéma final doit distinguer audit métier d'application et journal de sécurité/gouvernance.

## 6. Matrice d'autorisation à définir explicitement

| Opération | Permission envisagée | Garde supplémentaire |
|---|---|---|
| Soumettre une demande pour soi | `access:request` | sujet cible = identité canonique de l'acteur |
| Lire ses demandes | `access:request:read-own` | filtre demandeur côté serveur |
| Lire les demandes d'une application | `access:request:review` | périmètre application + fonction approbateur |
| Approuver/rejeter | `access:request:decide` | approbateur distinct, motif obligatoire |
| Provisionner | `access:provision` | approbation valide + exécutant distinct selon risque |
| Révoquer | `access:revoke` | scope application + justification + audit |
| Administrer le catalogue des rôles | non défini | hors workflow ; revue séparée obligatoire |

Ces codes sont des propositions, pas des permissions enregistrées ou accordées. Aucun grant de production n'est implicite.

## 7. Contrôles transactionnels et audit

- Résoudre les références depuis la base ; ne jamais faire confiance à application_id, role_id, target_identity_id ou actor_id fournis par le client sans contrôle.
- Utiliser une transaction et un verrouillage optimiste/pessimiste sur la demande pour empêcher double décision.
- Écrire l'événement de gouvernance dans la même transaction que la transition.
- Utiliser exclusivement l'horloge serveur UTC.
- Masquer les identifiants externes et limiter les motifs ; ne jamais journaliser access tokens, refresh tokens, secrets ou claims complets.
- Les refus ne doivent pas être persistés par un contournement de RLS ; définir un canal de sécurité dédié avant d'exiger une télémétrie durable des refus.
- Toute erreur d'audit doit annuler l'opération sensible.

## 8. Scénarios d'abus et tests d'acceptation

Avant toute route d'écriture, automatiser au minimum :
- demandeur tentant de s'approuver lui-même ;
- approbateur tentant d'approuver une demande dont il est la cible ;
- demandeur modifiant application, cible ou rôle après soumission ;
- demande sur rôle inconnu, désactivé ou hors application ;
- rôle privilégié demandé par un approbateur non habilité ;
- double approbation concurrente et répétition idempotente ;
- provisionnement après révocation/expiration de l'approbation ;
- exécution par acteur différent/non autorisé ;
- demandeur tentant d'appeler directement les endpoints d'affectation ;
- approbateur désactivé, identité cible désactivée, application suspendue ;
- révocation d'une affectation et refus de la requête suivante ;
- lecture inter-application/IDOR, RLS et accès PostgreSQL non propriétaire ;
- panne audit/DB au milieu d'une opération (rollback complet) ;
- impossibilité de supprimer ou réécrire l'historique ;
- absence d'IdP ou d'approbateur : refus explicite.

## 9. Phasage de réalisation

1. Revue du modèle et validation de la politique de rôles/approbateurs.
2. Décision sur IdP, identité canonique, récupération et cycle de vie des comptes.
3. Schéma et migration `access_requests`, contraintes, index, RLS et journal append-only.
4. Services métier transactionnels et tests de transitions/concurrence/idempotence.
5. API de soumission et lecture limitée au demandeur.
6. API de décision séparée, protégée par approbation indépendante.
7. Provisionnement distinct, revalidation complète, affectation atomique et audit.
8. Révocation, tests d'immédiateté, runbooks et revue de sécurité indépendante.
9. UI uniquement après stabilisation des contrats backend et des politiques.

## 10. Décision de ce lot

Ce lot est documentaire uniquement. Il n'ajoute aucune table, migration, route, permission, affectation, identité, configuration OIDC ou secret. Le modèle existant confirme que les briques de base d'identité et de rôles existent, mais pas le workflow d'approbation. La prochaine étape de code dépend d'une politique d'approbation et d'un IdP réellement sélectionné ; il serait dangereux de les inventer.
