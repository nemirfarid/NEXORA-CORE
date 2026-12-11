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
| GOV-01 | Fournisseur d'identité | Standard OIDC retenu ; fournisseur, tenant/issuer et cycle de vie restent à choisir | PRINCIPE VALIDÉ — FOURNISSEUR À DÉCIDER | Choix du fournisseur, issuer(s) approuvés, processus de vérification/récupération et responsable |
| GOV-02 | Éligibilité des rôles par application | Matrice/allowlist distincte pour chaque application | PRINCIPE VALIDÉ — MATRICES À ÉTABLIR | Inventaire autorisé et matrice validée séparément pour BEAUTIZY, MEDIZY et ILMIZY |
| GOV-03 | Portée des permissions | Socle technique partagé ; permissions isolées par application | PRINCIPE VALIDÉ | Analyse des permissions effectives et tests d'isolation avant toute mise en œuvre |
| GOV-04 | Classification des rôles | Trois niveaux de risque : faible, élevé et critique | PRINCIPE VALIDÉ — MAPPAGE À ÉTABLIR | Classification de chaque rôle réel après revue des permissions et des données accessibles |
| GOV-05 | Approbateurs | Responsable initial du projet identifié comme responsable de gouvernance ; validation indépendante requise pour les privilèges sensibles | PRINCIPE VALIDÉ — HABILITATIONS À DÉSIGNER | Désignation des approbateurs habilités, périmètre d'application et preuve de séparation d'avec le demandeur |
| GOV-06 | Provisionnement et séparation des tâches | Séparer demande, approbation et exécution ; aucune auto-attribution de privilèges | PRINCIPE VALIDÉ — MODALITÉS À DÉFINIR | Matrice demandeur/approbateur/exécuteur et procédure de quorum pour privilèges élevés |
| GOV-07 | Récupération et dernier approbateur | Récupération sécurisée avec une seconde personne de confiance | PRINCIPE VALIDÉ — PERSONNE ET PROCÉDURE À DÉSIGNER | Identité autorisée, runbook approuvé et démonstration qu'aucun acteur ne peut s'auto-élever |
| GOV-08 | Durée et conservation | Expiration, révision périodique et conservation conforme aux obligations légales | PRINCIPE VALIDÉ — DURÉES À FIXER | Politique opérationnelle et juridique documentée, durées et règles de suppression/anonymisation |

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

## 6. Décision de ce lot — acceptation des principes

Le 12 décembre 2026, le responsable initial du projet a accepté les huit recommandations de conception présentées pour NEXORA. Cette acceptation est consignée comme validation des principes d'architecture et de gouvernance, et non comme autorisation d'inventer ou d'activer des paramètres opérationnels absents.

Principes acceptés :
- OIDC comme standard d'identité ; le fournisseur, le tenant et les issuer(s) restent à sélectionner et vérifier.
- Matrice d'éligibilité distincte pour BEAUTIZY, MEDIZY et ILMIZY ; les rôles réels restent à inventorier et valider.
- Socle technique partagé avec permissions isolées par application.
- Trois niveaux de risque (faible, élevé, critique) ; l'affectation des rôles réels à ces niveaux reste à effectuer.
- Le responsable initial du projet assure la responsabilité de gouvernance ; les privilèges sensibles exigent une validation indépendante. Les personnes/groupes habilités et leurs périmètres restent à désigner.
- Séparation entre demande, approbation et exécution ; aucune auto-attribution de privilèges. Les modalités et quorums éventuels restent à définir.
- Récupération sécurisée impliquant une seconde personne de confiance ; cette personne et le runbook restent à désigner et approuver.
- Expiration, révision périodique et conservation conforme aux obligations légales ; les durées et règles précises restent à documenter.

En conséquence, GOV-01 à GOV-08 ne sont plus des principes sans orientation : les orientations ci-dessus sont acceptées. Les éléments indiqués « à décider », « à désigner », « à établir » ou « à fixer » demeurent des prérequis non résolus. Cette acceptation ne vaut ni sélection d'un fournisseur, ni inventaire de production, ni attribution de rôle/grant, ni désignation d'approbateur ou de personne de secours, ni validation juridique des durées.

Aucun modèle ORM, migration, endpoint, permission, identité, membership, rôle, grant, secret, donnée de production ou dépôt applicatif n'est modifié. La PR demeure un brouillon non fusionné et aucun déploiement n'est autorisé.
