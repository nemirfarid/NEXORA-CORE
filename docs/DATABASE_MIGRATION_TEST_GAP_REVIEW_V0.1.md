# NEXORA CORE — Revue des tests de migration et écarts de couverture v0.1

Date : 2026-12-11
Statut : revue documentaire basée sur le code du dépôt au commit f839f91dfdd3601f5945dbba68e253a44ca30078. Aucun test n'a été exécuté localement par cette revue ; les validations CI sont suivies séparément.

## 1. Sources inspectées
- backend/alembic/env.py
- backend/alembic/versions/0002_identity_and_authorization.py
- backend/alembic/versions/0003_application_modules.py
- backend/alembic/versions/0004_audit_events.py
- backend/app/db/session.py
- backend/tests/test_database.py
- backend/tests/test_postgres_rls.py

## 2. Couverture existante confirmée

### SQLite et Alembic
test_database.py :
- vérifie que PRAGMA foreign_keys vaut 1 sur le moteur SQLite construit par l'application ;
- teste la persistance simple d'un CoreSetting via ORM ;
- exécute Alembic upgrade head, vérifie la présence des tables, lance alembic check, downgrade base, puis upgrade head ;
- teste l'unicité issuer/subject et le rejet d'une FK invalide.

Cette couverture vérifie le cycle de schéma sur une base de test, mais le test de migration ne pré-remplit pas les tables avec des données métier avant upgrade/downgrade. Il ne démontre donc pas la conservation d'un jeu historique lors d'une future migration de transformation.

### PostgreSQL RLS
test_postgres_rls.py :
- utilise des URL admin et application séparées ;
- vérifie que le rôle applicatif restreint ne voit pas les lignes sans contexte transactionnel ;
- vérifie l'isolation entre applications pour les modules ;
- vérifie les écritures non autorisées et le reset du contexte transactionnel ;
- vérifie le caractère append-only d'audit_events, y compris contre les tentatives de mutation par l'utilisateur admin/migration ;
- vérifie une création concurrente de module en conflit.

Ces tests sont précieux, mais ils ne valident pas encore les futures tables d'accès, demandes, approbations ou événements de workflow puisqu'elles ne sont pas implémentées.

### Migrations observées
- 0002_identity_and_authorization.py crée applications, identities, memberships, roles, permissions et leurs tables d'association.
- 0003_application_modules.py ajoute les modules et une politique RLS PostgreSQL app-scoped.
- 0004_audit_events.py ajoute les événements d'audit, RLS PostgreSQL et triggers append-only PostgreSQL/SQLite.
- env.py utilise le metadata SQLAlchemy, compare_type=True, et une URL issue de l'environnement ou de la configuration.

## 3. Écarts et risques à traiter

### G1 — données historiques lors des migrations
Le cycle Alembic SQLite existant démarre sans données représentatives. Il manque un scénario qui insère un jeu de données lié avant upgrade, vérifie les mêmes identifiants et relations après upgrade, puis vérifie une restauration ou un rollback contrôlé sur copie.

Risque : une migration peut réussir sur une base vide tout en perdant, dupliquant ou détachant des données historiques.

### G2 — portée RLS future
Les tests PostgreSQL démontrent le modèle pour les modules et l'audit. Ils ne prouvent pas que de nouvelles tables de demandes et d'événements auront les mêmes propriétés.

Risque : une nouvelle table pourrait être oubliée dans la politique RLS, exposée au rôle runtime ou insuffisamment protégée contre les mutations.

### G3 — cascade et conservation historique
La migration 0002 déclare ON DELETE CASCADE pour plusieurs relations memberships, identities et rôles. C'est le comportement existant et il ne doit pas être changé implicitement dans cette revue. En revanche, les futures tables d'historique de demandes/décisions doivent éviter qu'une suppression d'identité, membership, application ou rôle efface leur preuve historique. Le modèle exact (FK RESTRICT, références historiques non destructives, anonymisation légale) doit être décidé explicitement.

### G4 — parité SQLite/PostgreSQL
SQLite ne simule pas les politiques PostgreSQL RLS. Les tests SQLite couvrent FK et cycle Alembic ; les tests PostgreSQL couvrent RLS et triggers. Il faut garder deux suites complémentaires et ne pas considérer le passage SQLite comme preuve de sécurité RLS.

### G5 — downgrade avec données nouvelles
Le test actuel downgrade jusqu'à base sur une base de test et ne vérifie pas le traitement de données de workflow nouvelles. Pour les futures tables append-only, un downgrade destructif pourrait supprimer des décisions et événements déjà produits.

Risque : un downgrade techniquement possible n'est pas nécessairement acceptable sur un environnement contenant des données réelles.

## 4. Plan de tests à ajouter avant toute migration de gouvernance

| ID | Test futur | Moteur | Critère d'acceptation |
|---|---|---|---|
| M1 | Pré-remplir les tables existantes, appliquer migration, comparer PK/FK/comptages | SQLite + PostgreSQL | aucune perte ni relation orpheline |
| M2 | Upgrade depuis chaque révision supportée | SQLite + PostgreSQL | révision finale et contraintes exactes |
| M3 | Rejouer une migration de données idempotente | SQLite + PostgreSQL | aucune duplication |
| M4 | Tester unicité et courses sur demandes équivalentes | PostgreSQL, et SQLite si scénario supporté | un seul résultat valide |
| M5 | Lire sans contexte, avec contexte A, puis demander B | PostgreSQL rôle non-owner | zéro fuite inter-application |
| M6 | Tester INSERT/UPDATE/DELETE des événements workflow | SQLite + PostgreSQL | append-only effectif selon la politique |
| M7 | Tester suppression identité/membership/application/rôle | SQLite + PostgreSQL | historique conservé selon décision approuvée |
| M8 | Restaurer backup puis vérifier schéma, données, RLS, triggers et version Alembic | SQLite + PostgreSQL | restauration vérifiée et reproductible |
| M9 | Tester downgrade sur copie jetable avec données de workflow | SQLite + PostgreSQL | perte connue, documentée et explicitement acceptée |
| M10 | Vérifier les droits du rôle runtime et l'absence de BYPASSRLS | PostgreSQL | privilèges minimaux et politiques effectives |

Tous les tests PostgreSQL de RLS doivent se connecter avec le rôle applicatif non propriétaire et sans attribut BYPASSRLS. Les tests admin/migration doivent être séparés des tests runtime.

## 5. Ordre d'exécution recommandé
1. Ajouter un fixture historique minimal et déterministe pour le schéma courant, sans données de production.
2. Étendre le test SQLite de migration pour vérifier les identifiants, relations, valeurs et contraintes après upgrade.
3. Ajouter l'équivalent PostgreSQL au workflow CI existant.
4. Construire les tests RLS d'une table temporaire de test ou d'une future migration seulement lorsque le modèle métier est validé.
5. Tester la restauration sur une copie indépendante avant tout essai de downgrade.
6. Faire examiner les tests et le runbook par une revue de sécurité indépendante.

## 6. Blocages non résolus
- Aucun inventaire réel de base de production n'a été fourni.
- La matrice d'éligibilité des rôles par application n'est pas validée.
- Le choix de l'IdP, les règles d'identité canonique, les approbateurs indépendants et les exécutants de provisioning ne sont pas définis.
- La politique de conservation, anonymisation et suppression des références historiques n'est pas approuvée.

## 7. Décision
Cette revue ne constitue pas une autorisation de migration. Le prochain changement de code autorisé, après validation du modèle métier, pourra être l'ajout de tests non destructifs sur une base de test synthétique.

À ce stade : aucun fichier Alembic, modèle ORM, endpoint, grant, rôle, permission, identité, membership, donnée de production, dépôt applicatif ou déploiement n'est modifié.
