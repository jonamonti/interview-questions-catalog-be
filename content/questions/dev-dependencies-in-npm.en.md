---
slug: dev-dependencies-in-npm
language: en
title: How do you install a package in "dev" mode, and what is it for?
label: devDependencies
difficulty: easy
tags: [node, npm, dependency]
verified: 2026-12-02
---

You install a package in "dev" mode with the `--save-dev` flag (short form `-D`): `npm install --save-dev eslint`. npm records it under `devDependencies` in `package.json`, for packages you need to develop and build the project, but not to run it in production.

In short: these are the tools that help you build and check the code (testing, linting, compiling, formatting), and the running application never loads them.

```bash
npm install --save-dev jest
npm install -D typescript
```

The result in `package.json`:

```json
{
  "dependencies": {
    "express": "^5.0.0"
  },
  "devDependencies": {
    "jest": "^30.0.0",
    "typescript": "^6.0.0"
  }
}
```

## `dependencies` versus `devDependencies`

- **`dependencies`:** packages the application needs in production. Installing with no flag, or with `-P` / `--save-prod` (the default), puts a package here.
- **`devDependencies`:** packages needed only for local development and testing. Typical examples are a test framework (Jest), a linter (ESLint), a formatter (Prettier), a compiler or type checker (TypeScript), and type definitions (`@types/...`).

Why separate them: a production install can leave the development tools out, which makes installs faster, images and deployments smaller, and reduces the code that could contain vulnerabilities in production.

## How the split is used

- **`--omit=dev`** (`npm install --omit=dev`, or `npm ci --omit=dev`) skips the `devDependencies` on disk. They are still recorded in the lockfile. npm does this automatically when the environment variable `NODE_ENV` is set to `production`.
- **Libraries** that you publish: a consumer who installs your package only gets your `dependencies`, not your `devDependencies`.
- **You can edit it by hand:** add the package under the right key in `package.json` with a version range, and run `npm install`.

## A common trap

Something your build needs, such as TypeScript, is a `devDependency`, but a deployment platform that sets `NODE_ENV=production` before `npm ci` will **not install it**, and the build fails with "tsc: not found". Fix it by installing the dev dependencies in the build step (`npm ci --include=dev`) and omitting them only in the final run, or by building before you set production mode. This project's hosting needed exactly that.

## References

- [Specifying dependencies and devDependencies in a package.json file (npm documentation)](https://docs.npmjs.com/specifying-dependencies-and-devdependencies-in-a-package-json-file)
- [npm install: save flags and --omit (npm documentation)](https://docs.npmjs.com/cli/v11/commands/npm-install)
- [npm ci (npm documentation)](https://docs.npmjs.com/cli/v11/commands/npm-ci)
