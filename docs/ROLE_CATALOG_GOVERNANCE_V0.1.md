# NEXORA CORE — Revue du catalogue de rôles et matrice d'éligibilité v0.1

Statut : revue documentaire du dépôt. Ce document ne crée aucun rôle, permission, grant ou paramétrage de production.

## 1. Résultat vérifiable de l'inventaire

L'inspection de `backend/app/db/models.py`, de la migration `0002_identity_and_authorization.py` et des tests d'autorisation montre :

- `roles.code` est globalement unique ; aucun `application_id`, niveau de risque, indicateur assignable ou statut actif n'est porté par `Role`.
- `permissions.code` est également global ; les permissions sont liées à un rôle par `role_permissions`.
- `membership_roles` relie une affectation à une membership, donc à une application par l'intermédiaire de `memberships`. Cela limite l'effet d'une affectation à la membership, mais ne définit pas l'éligibilité métier du rôle dans cette application.
- La migration `0002_identity_and_authorization.py` crée bien les tables RBAC centrales (`roles`, `permissions`, `memberships`, `membership_roles`, `role_permissions`) : le socle RBAC existe donc déjà dans le schéma. En revanche, `role_permissions` ne porte aucun `application_id` et `roles` n'est pas relié à un catalogue d'éligibilité par application. Un même rôle canonique et son mapping de permissions peuvent donc être réutilisés dans plusieurs memberships d'applications ; l'isolation de l'affectation par membership ne suffit pas à exprimer ni à faire respecter une politique d'éligibilité application-rôle.
- La migration initiale ne crée aucun catalogue de rôles ou permissions par défaut.
- Les codes observés dans les tests (`registry_manager`, `registry_reader`, `catalog_reader`, `directory_reader`, `records_reader`) sont construits dans des fixtures de test. Ils ne constituent pas un catalogue de production ni une preuve d'usage réel.
- Les permissions `users:read`, `roles:read` et `audit:read` utilisées par les fixtures sont accordées explicitement dans les tests uniquement.

Conclusion : aucune matrice réelle d'éligibilité BEAUTIZY/MEDIZY/ILMIZY ne peut être déduite du dépôt. Il serait trompeur de présenter les rôles des tests comme des rôles métier validés.

## 2. Décision de conception recommandée

Adopter un catalogue central de définitions de rôles, avec une éligibilité explicite par application, au lieu de dupliquer les définitions globales.

Tables candidates :
- `roles` : définition canonique et stable du rôle (code, description, nature système).
- `application_roles` : association `application_id + role_id`, avec `is_assignable`, `risk_level`, `requires_independent_approval`, `requires_separate_provisioner` et timestamps.
- `role_permissions` : conserver le mapping des permissions, mais décider explicitement si une permission est globale ou scoped à une application. Ne pas supposer qu'un rôle éligible dans une application peut porter toute permission globale.
- éventuellement `permission_scopes` ou `application_permissions` si les permissions doivent être autorisées par application ; à arbitrer avant migration.

Cette option évite la duplication de codes de rôle tout en rendant vérifiable le périmètre d'affectation. L'API de demandes doit référencer une association `application_roles` éligible, pas seulement un `role_id`.

## 3. Matrice de risque proposée (classes, pas rôles existants)

| Niveau | Exemples de capacité | Politique minimale proposée |
|---|---|---|
| Faible | lecture limitée d'un registre non sensible, sans capacité de modification | approbation selon la politique de l'application ; aucune élévation implicite |
| Élevé | modification de configuration, accès à des données restreintes ou administration métier | approbateur habilité distinct du demandeur ; exécution séparée lorsque l'impact le justifie |
| Critique | gestion des rôles, permissions, approbateurs, politiques de sécurité ou audit | double contrôle ou quorum, demandeur/approbateur/exécutant distincts et procédure de secours indépendante |

Ces trois niveaux correspondent au principe de classification accepté le 12 décembre 2026. Ils ne sont pas des permissions ni des niveaux déjà présents dans le code. Chaque rôle devra être classé après analyse de ses permissions effectives et des données réellement accessibles.

## 4. Matrice d'éligibilité par application : état honnête

| Application | Rôles de production vérifiés | Éligibilité vérifiée |
|---|---|---|
| BEAUTIZY | Aucun catalogue fourni dans le dépôt | Non définie |
| MEDIZY | Aucun catalogue fourni dans le dépôt | Non définie |
| ILMIZY | Aucun catalogue fourni dans le dépôt | Non définie |

Les rôles de test ne doivent pas être copiés dans cette matrice. Aucun rôle ADMIN par défaut ou rôle universel ne doit être créé pour remplir les cases vides.

## 5. Invariants à imposer lors de la future migration

1. Une association application-rôle est explicitement activée avant qu'un rôle puisse être demandé ou provisionné.
2. Une association désactivée bloque les nouvelles demandes et le provisionnement, sans effacer les affectations ou événements historiques.
3. Les rôles classés Élevé ou Critique exigent une séparation stricte des acteurs selon la politique approuvée ; le niveau Critique exige un quorum ou un second approbateur indépendant.
4. Les permissions effectives sont calculées à partir des mappings persistés et du contexte d'application, jamais d'un code transmis par le client.
5. Une modification du mapping permissions d'un rôle doit être traitée comme une opération privilégiée, versionnée et auditée ; elle ne doit pas être incluse dans le simple workflow d'accès utilisateur.
6. Toute migration doit inventorier les rôles et grants déjà persistés avant d'activer des règles plus strictes. Aucune réinterprétation silencieuse des données historiques.
7. Le provisionnement doit échouer si le rôle n'est pas explicitement éligible pour l'application ciblée.

## 6. Prérequis avant migration

- Inventaire des rôles et mappings réellement présents dans une base cible autorisée (aucune base de production n'est accessible dans ce dépôt).
- Décision sur le caractère global ou applicatif des permissions.
- Validation des classes de risque et des règles d'approbation.
- Décision sur l'IdP et la résolution d'identité canonique.
- Politique de récupération d'urgence pour éviter de perdre le dernier approbateur.
- Plan de migration compatible SQLite et PostgreSQL, avec vérification préalable des données et stratégie de rollback.

## 7. Décision du lot

La revue documentaire est terminée ; la matrice applicative reste volontairement « non définie » faute de catalogue réel. Le principe accepté prévoit trois niveaux de risque (faible, élevé, critique) ; aucun rôle n'est encore classé. Aucun changement runtime ou de schéma n'est justifié à ce stade. La prochaine action sûre consiste à obtenir un inventaire contrôlé des rôles/mappings d'une base réelle et à faire valider leur classification, avant de créer `application_roles` ou des permissions d'approbation.
