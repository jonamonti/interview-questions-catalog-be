---
slug: what-is-a-linter
language: en
title: What is a linter? What linters do you know?
label: Linters
difficulty: easy
tags: [tooling, linter, javascript]
verified: 2026-12-02
---

A linter is a tool that reads your source code **without running it** and reports problems: likely bugs, practices that are known to cause trouble, and style inconsistencies. It catches mistakes while you are writing, in the editor and in CI, before they reach production, and many of the problems it finds can be fixed automatically.

## What a linter checks

- **Likely bugs:** an unused variable, a variable that is used but never defined, unreachable code, a comparison that is always true, a missing `await`.
- **Questionable practices:** things that are legal but known to cause trouble, such as `var` or `==` instead of `===`.
- **Style consistency:** naming, quotes, semicolons, import order. (Pure code formatting is usually left to a formatter, see below.)

The point is to find these problems from the code alone, which is called static analysis, so you do not need to run the program or write a test to see them.

## ESLint, the standard for JavaScript

ESLint is the most widely used linter for JavaScript and ECMAScript. Its main concepts:

- **Rules:** each rule checks one expectation and can take options. ESLint ships with hundreds of them, and you can write your own. Each rule is set to `off`, `warn` or `error`; an error makes the command exit with a failure code, which is what makes CI stop.
- **Configuration file:** `eslint.config.js` says which rules to use, which files they apply to, and which plugins and shared configs to load. ESLint lints nothing until you extend a shared config or turn rules on yourself.
- **Shareable configs:** presets distributed on npm, such as the recommended rule set or a popular style guide.
- **Plugins:** npm packages that add rules, configs or support for other things (React, Jest, accessibility rules).
- **Parsers:** turn code into a syntax tree. The default one handles standard JavaScript, and custom parsers handle other syntax, such as TypeScript.
- **Auto-fix:** some rules can fix the code for you, with `eslint --fix` or an editor extension.

```bash
npm init @eslint/config@latest   # creates eslint.config.js after a few questions
npx eslint .                     # lint the project
npx eslint . --fix               # apply the automatic fixes
```

## Other linters

| Tool                  | Notes                                                                                                                                                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **typescript-eslint** | the parser and about 100 extra rules that let ESLint work with TypeScript, including "typed linting", rules that use TypeScript's type information to find deeper problems such as promises that are never awaited                           |
| **Biome**             | a linter and a separate formatter in one tool; its linter has hundreds of rules and covers JavaScript, CSS, JSON and more, and it can migrate an existing ESLint configuration                                                               |
| **Oxlint**            | a linter from the Oxc project that presents itself as much faster than ESLint, with the main ESLint, TypeScript and popular plugin rules built in, and a migration tool; it can also run before ESLint with the overlapping rules turned off |
| **Stylelint**         | for CSS (and CSS-like languages)                                                                                                                                                                                                             |
| **markdownlint**      | for Markdown files                                                                                                                                                                                                                           |

## Linter versus formatter

A **formatter** (such as Prettier) only rewrites how the code looks: indentation, line breaks, quotes. A **linter** looks for problems in what the code does. They complement each other: use the formatter for layout, and the linter for bugs, with the linter's own style rules switched off where they would clash with the formatter (`eslint-config-prettier` does that for ESLint).

## In this project

Both repositories run `eslint .` in CI, together with the type checker, the build and the tests (the frontend also runs `prettier --check .`), and a pull request cannot be merged while one of those checks fails.

## References

- [Getting started (ESLint documentation)](https://eslint.org/docs/latest/use/getting-started)
- [Core concepts (ESLint documentation)](https://eslint.org/docs/latest/use/core-concepts/)
- [typescript-eslint](https://typescript-eslint.io/)
- [Linter (Biome documentation)](https://biomejs.dev/linter/)
- [Linter (Oxc documentation)](https://oxc.rs/docs/guide/usage/linter.html)
