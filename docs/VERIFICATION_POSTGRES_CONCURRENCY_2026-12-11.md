# PostgreSQL concurrency verification — 2026-12-11

## Scope

Validated the concurrent duplicate module creation regression test added in commit
`aeb236a79b95cd553503ae2e996641161dfabdcf`.

The test starts two independent SQLAlchemy sessions against PostgreSQL, synchronizes
their insert attempts with a barrier, and verifies that the per-application
`(application_id, module_key)` uniqueness constraint allows exactly one creation
and rejects the competing transaction. It then verifies that exactly one row exists.

## CI evidence

- Push Backend CI: run `48846463084` — frontend and backend jobs completed successfully.
- Pull Request Backend CI: run `48846472760` — frontend and backend jobs completed successfully.
- Push Security Audit: run `48846463028` — Python dependency audit, JavaScript dependency audit and full-history Gitleaks passed.
- Pull Request Security Audit: run `48846472727` — Python dependency audit, JavaScript dependency audit and full-history Gitleaks passed.

The backend workflows completed PostgreSQL initialization, migrations, restricted
application-role provisioning and the full test step successfully.

## Boundaries

This is CI evidence for the concurrency test and the current automated checks. It
does not constitute a production migration/restore rehearsal, deployment approval,
or independent security review. PR #1 remains open and draft; do not merge or deploy.
