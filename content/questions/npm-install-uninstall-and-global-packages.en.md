---
slug: npm-install-uninstall-and-global-packages
language: en
title: How do you install, uninstall and globally install packages with npm?
label: npm install
difficulty: easy
tags: [node, npm, package-manager]
verified: 2026-12-02
---

With a `package.json` in your project, `npm install` installs the packages it lists, `npm install <package>` adds a new one, `npm uninstall <package>` removes one, and the `-g` flag does the same for packages installed globally on your machine instead of in the project.

## Install

```bash
npm install                 # install everything listed in package.json
npm install express         # add a package (latest version) to "dependencies"
npm install express@4.21.0  # a specific version
npm install "express@^4.0.0" # the newest version in a range (quote ranges)
npm install express@beta    # whatever a tag points to
```

- **With no arguments,** npm installs every dependency from `package.json` into `node_modules`. If there is a lockfile (`package-lock.json`), it uses the exact versions recorded there, as long as they satisfy the ranges in `package.json`; otherwise it resolves new versions and updates the lockfile.
- **With a package name,** npm downloads the package and its own dependencies, and **saves it** to `package.json` by default, so the next person gets it too.
- **`npm ci`** is the variant for automated environments (CI, deployments). It requires a lockfile, deletes `node_modules` first, never changes `package.json` or the lockfile, and fails if the two disagree. It gives a clean and reproducible install.

## Uninstall

```bash
npm uninstall express
```

It removes the package from `node_modules`, from the lists in `package.json` (`dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`) and updates the lockfile. With `--no-save` it leaves the package listed in `package.json`.

## Global packages

```bash
npm install -g typescript     # install globally
npm uninstall -g typescript   # uninstall globally
npm ls -g --depth=0           # list what is installed globally
npm root -g                   # where global packages live
```

`-g` (`--global`) installs into a folder on your machine, not into the project, and links the package's executables into your global `bin` directory, so you can run the command from any folder.

**Global or local?** Use a **local** install for anything your project needs (libraries you `require` or `import`, and the tools your scripts use), so that every developer and the CI get the same versions from `package.json`. Global installs are for tools you use on your own machine, outside any project. To run a package's command without installing it at all, use `npx`.

If a global install fails with an `EACCES` permissions error, npm's advice is to reinstall Node with a version manager, or to change npm's default directory, rather than using `sudo`.

## Flags that decide where it is saved

| Flag                    | Meaning                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `-P`, `--save-prod`     | save to `dependencies` (the default)                                                           |
| `-D`, `--save-dev`      | save to `devDependencies`                                                                      |
| `-O`, `--save-optional` | save to `optionalDependencies`                                                                 |
| `-E`, `--save-exact`    | record the exact version instead of a range such as `^4.0.0`                                   |
| `--omit=dev`            | do not install `devDependencies` (npm does this automatically when `NODE_ENV` is `production`) |

## References

- [npm install (npm documentation)](https://docs.npmjs.com/cli/v11/commands/npm-install)
- [npm uninstall (npm documentation)](https://docs.npmjs.com/cli/v11/commands/npm-uninstall)
- [npm ci (npm documentation)](https://docs.npmjs.com/cli/v11/commands/npm-ci)
- [Downloading and installing packages globally (npm documentation)](https://docs.npmjs.com/downloading-and-installing-packages-globally)
