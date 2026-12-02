---
slug: managing-node-versions-in-a-project
language: en
title: How do you manage different versions of Node in a project?
label: Node versions
difficulty: medium
tags: [node, versioning, tooling]
verified: 2026-12-02
---

You do two things: **declare** which Node.js version the project needs, in a file inside the repository, and use a **version manager** that installs that version and switches to it for you. Then you make sure everything else (CI, the hosting platform, the Docker image) reads or repeats that same version, so the code runs in development on the same major version as in production.

## 1. Declare the version in the repository

- **`.nvmrc`:** a one-line file in the project root with a version, such as `22`, `22.11` or `lts/*`. nvm reads it when you run `nvm use` or `nvm install` with no argument, and it searches the parent directories if the current one has none. Other tools and hosts read this file too.
- **`.node-version`:** the same idea with a different file name, which fnm and some hosting platforms read.
- **`engines` in `package.json`:** declares which Node and npm versions the package works with, as a semver range:

```json
{
  "engines": {
    "node": "22.x"
  }
}
```

By default npm treats `engines` as advisory: it only prints a warning if the version does not match. With the `engine-strict` configuration option the mismatch becomes an error.

## 2. Use a version manager

| Tool      | How it works                                                                                                                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **nvm**   | a bash script (so not native on Windows) loaded into each shell; `nvm install 22`, `nvm use 22`, `nvm ls`, `nvm alias default 22`, `nvm install --lts`. Changes apply to the current shell only, and new shells use the default alias |
| **fnm**   | a fast, cross-platform version manager written in Rust; it reads `.nvmrc` and `.node-version`, and can switch automatically when you change directory (`--use-on-cd` in your shell profile)                                           |
| **Volta** | a Rust tool that uses shims in your `PATH` instead of shell hooks, works on Windows and Unix shells, and `volta pin node@20` records the version in the project so it switches automatically in that directory                        |

All of them make it possible to have several Node versions installed side by side and to use a different one in each project.

## 3. Make the other places match

- **CI:** tell the pipeline which version to use. In GitHub Actions, `actions/setup-node` takes a `node-version` (or can read a version file).
- **Hosting:** platforms either read a file or have a setting. A deploy that silently used a newer Node than the tests do is a real source of "works on my machine" bugs.
- **Docker:** pin the base image to the major version you use (for example `node:22`), so it matches too.

## 4. Choose the versions on purpose

Node follows a release schedule: each major version spends about six months as _Current_, and the even-numbered ones then move to LTS (Long-Term Support), which gets fixes for around 30 months. Production applications should use an Active LTS or Maintenance LTS release, never an end-of-life one. Check nodejs.org for the current table, and plan to upgrade before your version reaches its end of life.

When you upgrade a project: change the declared version in the files above, update CI and hosting, run the tests, and read the release notes for breaking changes.

## In this project

Both repositories declare `"node": "22.x"` in `engines`, the frontend also has a `.nvmrc` with `22`, and the CI runs on Node 22. This was added after the hosting platform started using a newer default version than the one the tests ran on.

## References

- [nvm: Node Version Manager](https://github.com/nvm-sh/nvm)
- [fnm: Fast Node Manager](https://github.com/Schniz/fnm)
- [Volta documentation](https://docs.volta.sh/guide/)
- [package.json: engines (npm documentation)](https://docs.npmjs.com/cli/v10/configuring-npm/package-json#engines)
- [Node.js releases (nodejs.org)](https://nodejs.org/en/about/previous-releases)
