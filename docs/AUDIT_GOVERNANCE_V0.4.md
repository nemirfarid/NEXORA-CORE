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

## Minimisation et redaction

Les métadonnées d'audit utilisent une liste blanche : `module_key`, `changed_fields`, `reason_code`, `approval_reference`. Les autres clés sont écartées, notamment les jetons, mots de passe, en-têtes d'autorisation et charges utiles arbitraires. Les valeurs métier complètes ne sont jamais copiées dans l'événement.

## Atomicité

Les événements de succès sont insérés dans la même transaction que l'opération du registre. Si l'opération métier échoue ou est annulée, l'événement est également annulé.

## Limites

- Les refus d'autorisation ne sont pas encore persistés comme événements ; ils sont refusés côté serveur.
- La suite CI valide 39 tests, dont une intégration PostgreSQL réelle pour RLS et append-only.
- Les routes HTTP de gestion du registre ne sont pas exposées.
- Les opérations à fort impact (élévation de privilèges, export massif, transfert de propriété, suppression globale) ne sont pas disponibles. Un mécanisme d'approbation humaine devra être ajouté avant leur activation.
- La conservation, rotation, export sécurisé et surveillance des journaux relèvent de la préparation à la production.
