# NEXORA CORE — Registre des décisions de gouvernance v0.1

Statut : registre de préparation. Aucune décision métier ou d'exploitation n'est réputée approuvée par ce document.

## 1. Objet

Centraliser les décisions qui conditionnent la migration du catalogue d'éligibilité des rôles et du workflow des demandes d'accès. Ce registre évite de confondre :
- un fait observé dans le dépôt ;
- une option de conception proposée ;
- une décision approuvée par une autorité compétente ;
- une configuration réellement présente dans un environnement.

Les fixtures, exemples JSON et noms de rôles des tests ne sont jamais des preuves de rôles ou de grants de production.

## 2. Registre des décisions bloquantes

| ID | Décision | Options à arbitrer | État actuel | Preuve requise pour lever le blocage |
|---|---|---|---|---|
| GOV-01 | Fournisseur d'identité | IdP OIDC retenu, tenant/issuer autorisé, méthode de cycle de vie | NON DÉCIDÉ | Choix formel, issuer(s) approuvés, processus de vérification/récupération et responsable |
| GOV-02 | Éligibilité des rôles par application | Association explicite application-rôle ou allowlist versionnée | NON DÉCIDÉ | Inventaire autorisé et matrice validée séparément pour BEAUTIZY, MEDIZY et ILMIZY |
| GOV-03 | Portée des permissions | Catalogue global partagé ou permissions explicitement scellées par application | NON DÉCIDÉ | Décision d'architecture, analyse des permissions effectives et tests d'isolation |
| GOV-04 | Classification des rôles | Classes de risque et capacités correspondant à chaque rôle réel | NON DÉCIDÉ | Classification approuvée après revue des permissions et des données accessibles |
| GOV-05 | Approbateurs | Groupe ou identité habilitée, périmètre d'application, octroi indépendant | NON DÉCIDÉ | Politique d'habilitation et preuve de séparation d'avec le demandeur |
| GOV-06 | Provisionnement et séparation des tâches | Même acteur ou exécuteur distinct selon le risque ; quorum pour privilèges élevés | NON DÉCIDÉ | Matrice demandeur/approbateur/exécuteur et procédure de quorum approuvées |
| GOV-07 | Récupération et dernier approbateur | Procédure de secours indépendante, contrôles et journalisation | NON DÉCIDÉ | Runbook approuvé et démonstration qu'aucun acteur ne peut s'auto-élever |
| GOV-08 | Durée et conservation | Expiration des demandes, renouvellement, rétention et obligations de suppression/anonymisation | NON DÉCIDÉ | Politique opérationnelle et juridique documentée |

## 3. Faits techniques déjà établis

- Les identités sont canoniquement uniques par couple issuer/subject.
- Les rôles et permissions ont actuellement un code globalement unique.
- Les rôles ne portent pas d'éligibilité applicative ni de classification de risque.
- Les memberships sont liées à une application ; les associations MembershipRole héritent de ce périmètre.
- Le dépôt ne fournit pas d'inventaire réel des rôles/grants de production.
- Les codes vus dans les tests sont des données de fixtures et ne constituent pas un catalogue métier.
- Les endpoints Users/Roles existants sont en lecture seule ; ils ne listent pas les rôles assignables.
- Le fournisseur OIDC et le processus d'approbation de production ne sont pas configurés ou attestés par ce dépôt.

## 4. Règles de traitement

1. Ne pas transformer une option de conception en décision approuvée.
2. Ne pas remplir les matrices d'applications à partir des fixtures ou d'exemples.
3. Ne pas créer de rôle ADMIN, d'approbateur par défaut, de permission d'approbation ou de grant implicite.
4. Ne pas accepter un issuer, subject, application, rôle ou acteur d'approbation fourni par le navigateur comme preuve d'autorisation.
5. Ne pas exécuter de migration tant que GOV-01 à GOV-08 ne sont pas résolus ou explicitement exclus avec justification approuvée.
6. Une décision doit identifier son approbateur humain autorisé, sa date, son périmètre et la preuve associée ; ce registre ne signe ni n'approuve à la place de cette autorité.

## 5. Gates GO / NO-GO

**NO-GO** pour toute migration, route d'écriture, attribution ou déploiement si l'un des éléments suivants manque :
- IdP retenu et identité interne vérifiée ;
- inventaire de rôles/mappings provenant d'un environnement autorisé ;
- matrice d'éligibilité par application et classification des risques ;
- portée des permissions et habilitations d'approbation définies ;
- séparation des responsabilités et récupération d'urgence testables ;
- rétention, sauvegarde/restauration, RLS et tests des deux moteurs validés.

**GO** uniquement après preuve documentaire des décisions applicables, revue de sécurité, inventaire approuvé et validation de la stratégie de migration. Les succès CI du dépôt ne lèvent pas les décisions métier ou d'exploitation.

## 6. Décision de ce lot

Ce registre est documentaire uniquement. Tous les éléments GOV-01 à GOV-08 restent non décidés faute de décision autorisée ou d'inventaire réel fourni. Aucun choix d'IdP, rôle, permission, approbateur, quorum, rétention ou configuration n'est inventé.

Aucun modèle ORM, migration, endpoint, permission, identité, membership, rôle, grant, secret, donnée de production ou dépôt applicatif n'est modifié. La PR demeure un brouillon non fusionné et aucun déploiement n'est autorisé.
