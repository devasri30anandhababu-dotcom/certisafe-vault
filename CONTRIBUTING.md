# Contributing to CertiSafe Vault

Thank you for contributing to CertiSafe Vault.

## Branching & Pull Request Workflow
1. Pull the latest `main` branch before starting work.
2. Create a focused feature branch using a clear prefix:
   - `feat/...` — new feature
   - `fix/...` — bug fix
   - `test/...` — unit or integration tests
   - `docs/...` — documentation updates
   - `chore/...` — tooling, config, or cleanup
   - `ci/...` — CI/CD workflows
3. Keep each PR focused on one logical change.
4. Commit using your own GitHub account identity.
5. Run relevant checks before opening a PR:
   - Frontend: `npm run build`
   - Backend: `mvn test` (inside `backend/`)
6. Open a PR targeting `main` with a clear summary and verification steps.

## Security Rules
- Never commit `.env`, `.env.local`, database passwords, JWT secrets, or access tokens.
- Keep all personal data and database dumps out of Git.
- Always use environment variables for local credentials.
