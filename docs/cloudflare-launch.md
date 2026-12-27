# Cloudflare launch notes

This document previously recorded an internal deployment. For the current application, use the commands and requirements in [`README.md`](../README.md) and the scripts in [`package.json`](../package.json).

The repository contains configuration for preview and production Workers. A local build is `pnpm build:local`; deployment commands are listed in `package.json`. Validate OAuth callbacks, database access, uploads, and Repo Analyzer in the target environment before routing traffic to a new deployment.

Provider credentials previously appeared in diagnostic output. Rotate affected credentials before a public deployment and update the Cloudflare secret bindings. Do not commit credentials.
