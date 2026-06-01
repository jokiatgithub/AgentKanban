# Changelog

All notable changes to this project will be documented here.

This changelog begins with open-source preparation work. Earlier private prototyping is intentionally not represented as public release history.

## Unreleased

### Added

- Public project README with setup, architecture, deployment, and security notes.
- CI workflow for Worker typecheck and dashboard build checks.
- Contribution, security, code of conduct, and operating-model documentation.
- Architecture, development, and roadmap docs for repository sensemaking.
- Issue templates, pull request template, and Dependabot configuration.
- Placeholder-only environment examples for Worker and dashboard setup.

### Changed

- Cloudflare D1 configuration now ships with a placeholder `database_id`.
- Dependency update policy groups low-risk updates and avoids noisy major-version PRs.
- Roadmap is framed as a maintainer-authored proposal rather than proof of public adoption.

### Security

- Public setup docs warn against committing `.env`, `.dev.vars`, API keys, bearer tokens, and deployment-specific secrets.
- Example Worker URLs and dashboard API settings use placeholders.

## Release Notes Policy

Future releases should include:

- a short human-readable summary
- migration or setup notes
- known limitations
- whether the release was verified locally, in CI, or against deployed Cloudflare resources
