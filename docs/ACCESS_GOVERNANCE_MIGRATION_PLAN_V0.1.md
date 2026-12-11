# NEXORA CORE — Plan de migration de gouvernance des accès v0.1

Statut : plan technique préparatoire uniquement. Aucune migration n'est créée ou exécutée par ce document. Toute mise en œuvre reste bloquée jusqu'à validation des prérequis métier, de l'inventaire de données et des politiques d'accès.

## 1. Objectif et périmètre

Préparer l'évolution future du catalogue d'éligibilité des rôles et du workflow des demandes d'accès, sans altérer les identités, memberships, rôles, permissions ou affectations existants.

Le plan couvre :
- l'inventaire et la qualification des données avant migration ;
- la compatibilité SQLite et PostgreSQL ;
- une stratégie Expand/Contract avec déploiement progressif ;
- la préservation des données historiques et les règles de rétention ;
- les contrôles d'isolation/RLS et les tests avec un rôle PostgreSQL non propriétaire ;
- la sauvegarde, la restauration, le rollback et les critères de non-go.

Hors périmètre : choix de l'IdP, création de rôles métier, attribution de permissions, provisioning, endpoints d'approbation, modification des bases de production et déploiement.

## 2. État technique observé et limites

L'inspection du dépôt confirme :
- Alembic utilise le metadata SQLAlchemy et compare les types ; l'URL est résolue depuis `DATABASE_URL`, le fichier `.env` local ou la configuration Alembic.
- Le moteur SQLite active explicitement `PRAGMA foreign_keys=ON`.
- Les modèles utilisent des types SQLAlchemy portables pour les tables d'identité et d'autorisation ; les migrations existantes déclarent les contraintes FK et les index.
- `Membership` est unique par identité et application. Les liens MembershipRole et RolePermission ont des clés primaires composites.
- `Role.code` et `Permission.code` sont globalement uniques. Le modèle Role ne porte actuellement ni application, ni classification de risque, ni indicateur d'éligibilité.
- Les demandes d'accès et leurs événements métier n'existent pas encore dans le schéma décrit par le dépôt.
- Les mécanismes RLS et append-only PostgreSQL existants ne doivent pas être supposés automatiquement applicables à de nouvelles tables ; chaque nouvelle relation doit recevoir une politique explicite et des tests dédiés.

Aucune base de production n'est accessible dans le dépôt. Les fixtures des tests ne sont pas un inventaire de production.

## 3. Phase A — inventaire préalable obligatoire

Avant toute proposition de migration exécutable, réaliser un inventaire contrôlé, daté et approuvé sur chaque environnement autorisé :

1. Relever le moteur, sa version, le schéma courant et la révision Alembic.
2. Compter les applications, identités, memberships, rôles, permissions, liens membership-role et role-permission.
3. Détecter les doublons, orphelins, références invalides, codes inconnus, valeurs hors contraintes et associations incohérentes.
4. Extraire la liste des rôles réellement affectés par application, leurs permissions effectives et les identités/memberships actives, sans exporter de secrets ni de données métier.
5. Identifier les usages historiques de chaque rôle et les dépendances applicatives.
6. Distinguer données de production, staging, démonstration et fixtures de test.
7. Faire valider le catalogue canonique, l'éligibilité application-rôle, les classes de risque et les règles d'approbation par les responsables autorisés.
8. Produire un rapport d'écarts et une empreinte de l'inventaire ; conserver les données brutes dans l'environnement autorisé.

Critère de sortie : inventaire signé, anomalies résolues ou explicitement acceptées, matrice d'éligibilité validée. En l'absence de ces éléments, arrêt obligatoire.

## 4. Phase B — conception portable SQLite / PostgreSQL

### 4.1 Types et contraintes

- Employer les types SQLAlchemy/Alembic portables déjà utilisés dans le projet ; éviter les types natifs spécifiques à un moteur sans variante explicite.
- Utiliser des identifiants stables, des timestamps UTC et des contraintes nommées.
- Définir explicitement les longueurs, nullabilité, valeurs d'état et invariants de cohérence.
- Préférer des FK `ON DELETE RESTRICT` pour les demandes et événements historiques. Ne pas propager de cascade destructive vers les journaux.
- Vérifier la sémantique des valeurs booléennes, dates avec fuseau, JSON et valeurs par défaut sur les deux moteurs.
- Ne pas compter sur une contrainte partielle ou un comportement d'index identique sans vérifier sa prise en charge et son DDL sur les deux moteurs.

### 4.2 Unicité et index

- Définir l'idempotence avec une clé et un périmètre métier explicites.
- Pour une unicité conditionnelle (par exemple une seule demande pending équivalente), choisir une stratégie portable : contrainte/index partiel si support vérifié sur les deux moteurs, ou verrouillage/contrôle transactionnel avec contrainte complémentaire.
- Tester les collisions concurrentes et les courses entre soumission, approbation, provisionnement et révocation.
- Mesurer les plans de requête et vérifier les index de filtrage par application, statut, cible et date.

### 4.3 SQLite

- Vérifier que chaque connexion active `PRAGMA foreign_keys=ON`.
- Tester les limites de SQLite sur ALTER TABLE ; certaines modifications nécessitent une reconstruction contrôlée de table.
- Si une reconstruction est requise, copier explicitement les données, index, contraintes et triggers ; vérifier les comptages et les clés avant remplacement.
- Tester les migrations avec une base fichier persistante, pas uniquement une base mémoire.
- Ne pas considérer SQLite comme preuve des politiques RLS PostgreSQL : SQLite ne fournit pas une équivalence native de PostgreSQL RLS.

### 4.4 PostgreSQL

- Créer les nouvelles tables avec propriétaires, grants minimaux, RLS et politiques explicites.
- Activer et forcer RLS lorsque le modèle de sécurité le requiert ; vérifier les effets de BYPASSRLS, superuser et propriétaire de table.
- Exécuter les tests d'accès avec un rôle applicatif non propriétaire, sans BYPASSRLS, et vérifier refus inter-applications, absence de contexte, contexte invalide et absence de privilèges.
- Définir les triggers append-only pour les événements et vérifier qu'ils ne peuvent être contournés par le rôle runtime.
- Valider les opérations transactionnelles et les verrous sous concurrence réelle.

## 5. Phase C — stratégie Expand / Migrate / Contract

### C0 — préparation
- Geler le périmètre et approuver l'inventaire, les décisions de rôles/permissions et les politiques.
- Produire une sauvegarde vérifiée et une restauration de référence.
- Créer des migrations réversibles autant que possible et documenter les opérations non réversibles.

### C1 — Expand
- Ajouter uniquement les nouvelles tables, colonnes nullable ou structures compatibles, sans supprimer ni renommer les structures existantes.
- Ajouter les contraintes et index sans invalider les données existantes.
- Installer RLS, grants et protections append-only avant d'exposer les tables au runtime.
- Garder les nouvelles capacités inactives par défaut ; aucun endpoint ne doit écrire tant que les politiques ne sont pas validées.

### C2 — Migrate
- Effectuer une migration de données explicite, déterministe, idempotente et journalisée.
- Ne pas attribuer automatiquement de nouvelle éligibilité à un rôle historique.
- Préserver les identifiants et dates historiques ; ne pas réinterpréter une affectation existante comme une approbation.
- Comparer les nombres de lignes, relations, clés et empreintes avant/après.
- En cas d'anomalie, arrêter et restaurer selon le runbook ; ne pas poursuivre en mode best effort.

### C3 — Verify / Cutover
- Exécuter les tests fonctionnels, de sécurité, de migration, de concurrence et de restauration sur SQLite et PostgreSQL.
- Comparer les lectures de référence avant/après, vérifier les permissions effectives et les refus inter-applications.
- Activer la lecture/écriture uniquement après validation formelle des gates.
- Conserver une période d'observation et des métriques d'erreur, refus et intégrité.

### C4 — Contract
- Supprimer ou resserrer d'anciens chemins uniquement après preuve qu'aucun consommateur ne les utilise.
- Faire cette étape dans une migration distincte, après période de stabilité et sauvegarde restaurable.
- Ne jamais supprimer l'historique des demandes, décisions, affectations ou révocations pour simplifier le nouveau modèle.

## 6. Historique, rétention et intégrité

- Les demandes, décisions et événements sont conservés selon une politique de rétention approuvée ; pas de cascade de suppression.
- Les événements sont append-only et contiennent l'acteur interne résolu, le type d'événement, les états avant/après, la date serveur et une corrélation technique.
- Aucun token, secret, claim OIDC complet ou donnée métier BEAUTIZY/MEDIZY/ILMIZY ne doit être copié dans les journaux.
- Toute correction historique doit être représentée par un événement compensatoire autorisé, jamais par réécriture silencieuse.
- Définir séparément les règles de conservation, anonymisation et suppression légale ; ne pas les inventer dans la migration technique.

## 7. Sauvegarde, restauration et rollback

Avant chaque environnement :
1. Sauvegarder la base complète et les éléments nécessaires à sa restauration.
2. Pour PostgreSQL, utiliser un format de sauvegarde restaurable et vérifier les versions des outils client/serveur.
3. Pour SQLite, arrêter ou figer les écritures selon le mode de sauvegarde retenu et vérifier l'intégrité de la copie.
4. Restaurer dans un environnement isolé, appliquer ou rejouer le scénario de migration, puis vérifier la révision Alembic, les comptages, les contraintes, les index, les triggers et les politiques.
5. Conserver les journaux de sauvegarde/restauration et l'empreinte des artefacts.

Rollback :
- Avant cutover, désactiver les nouvelles fonctions et revenir à l'ancien chemin de lecture/écriture si les structures existantes restent intactes.
- Après écriture dans les nouvelles tables, ne pas supposer qu'un downgrade destructif est sûr. Préférer une restauration cohérente ou une migration corrective/compensatoire.
- Un downgrade Alembic n'est autorisé qu'après test sur copie restaurée et preuve qu'aucune donnée nouvelle ne serait perdue.
- Définir un responsable, une fenêtre, des critères de déclenchement et une durée cible de reprise avant le déploiement.

## 8. Matrice minimale de validation

| Contrôle | SQLite | PostgreSQL |
|---|---:|---:|
| Upgrade depuis la révision précédente | Obligatoire | Obligatoire |
| Downgrade sur copie jetable et contrôle de perte | Obligatoire | Obligatoire |
| FK activées et références orphelines | Obligatoire | Obligatoire |
| Unicité, CHECK, nullabilité et valeurs limites | Obligatoire | Obligatoire |
| Préservation des données et identifiants historiques | Obligatoire | Obligatoire |
| Idempotence et concurrence | Obligatoire | Obligatoire |
| Isolation applicative | tests de service | RLS + rôle non propriétaire |
| Refus sans contexte ou hors périmètre | tests de service | tests RLS/HTTP |
| Append-only et résistance aux modifications | trigger/contrôle applicatif | trigger + privilèges |
| Sauvegarde, restauration et reprise | copie restaurée | pg_dump/pg_restore restaurés |
| Parité des résultats ORM | Obligatoire | Obligatoire |

La CI doit exécuter les migrations sur les deux moteurs. Les tests PostgreSQL de sécurité doivent utiliser un rôle restreint réaliste et ne pas s'exécuter uniquement en tant que propriétaire.

## 9. Gates de décision et critères de non-go

GO uniquement si :
- inventaire réel autorisé et matrice rôle/application validée ;
- politique des permissions globales ou scoped décidée ;
- IdP, identité canonique, approbateur indépendant et exécutant séparé définis ;
- sauvegarde et restauration testées ;
- migration upgrade/downgrade et rollback documentés ;
- tests SQLite et PostgreSQL verts, incluant RLS avec rôle non propriétaire ;
- revue sécurité et approbation de changement obtenues.

NO-GO immédiat si :
- catalogue réel absent ou non validé ;
- rôle ou permission historique non classé ;
- données orphelines ou doublons inexpliqués ;
- politique RLS absente, contournable ou non testée ;
- restauration non vérifiée ;
- migration destructive, non idempotente ou non comprise ;
- tests d'un des moteurs en échec ;
- séparation des responsabilités ou procédure de secours non définie.

## 10. Décision actuelle

Ce document est un plan préparatoire. Les prérequis de gouvernance et l'inventaire de production ne sont pas disponibles dans le dépôt. Par conséquent :
- aucune migration Alembic n'est créée ou appliquée ;
- aucune table, colonne, contrainte, politique RLS ou trigger n'est modifié ;
- aucun rôle, permission, identité, membership ou grant n'est créé ou changé ;
- aucune route d'écriture, approbation ou provisioning n'est ajoutée ;
- aucun système de production ni dépôt applicatif n'est touché.

Prochaine étape technique autorisée : revue documentaire des migrations existantes et des tests de sécurité SQLite/PostgreSQL, puis validation d'un inventaire réel par les responsables habilités. La mise en œuvre reste bloquée jusqu'à satisfaction de tous les gates ci-dessus.
