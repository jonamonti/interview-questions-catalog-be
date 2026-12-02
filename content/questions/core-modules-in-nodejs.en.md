---
slug: core-modules-in-nodejs
language: en
title: What are the core modules that Node.js provides?
label: Core modules
difficulty: medium
tags: [node, module, standard-library]
verified: 2026-12-02
---

Node.js ships with a set of built-in (core) modules, compiled into the Node binary, that you can use without installing anything from npm. Together they are Node's standard library: they cover files, networking, processes, streams, cryptography, paths, events, compression, testing and more.

## How they are loaded

You load a core module by name. The `node:` prefix is recommended because it makes clear that the module is built in and not an npm package:

```js
const fs = require("node:fs"); // CommonJS
import path from "node:path"; // ES modules
```

- **Core modules always win.** `require("http")` returns the built-in module even if a package or a file with that name exists in your project, and Node does not search `node_modules` for it.
- **The prefix protects against tampering:** `require("node:fs")` always returns the real module, even if something has put a fake entry for `fs` in `require.cache`.
- **Some newer modules require the prefix** (for example `node:test` and `node:sqlite`), so that they cannot clash with npm packages that already use the name.
- `require("node:module").builtinModules` is the list of built-in module names.

## The ones you will use most

| Area             | Modules                                                 | What they are for                                                                          |
| ---------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Files and paths  | `fs`, `path`, `os`                                      | read and write files, build paths that work on every system, information about the machine |
| Networking       | `http`, `https`, `net`, `dns`, `tls`                    | servers and clients; `net` is raw TCP                                                      |
| Streams and data | `stream`, `buffer`, `zlib`, `readline`                  | process data in chunks, binary data, compression, read input line by line                  |
| Events and async | `events`, `timers`, `util`                              | `EventEmitter`, timers, helpers such as `util.promisify`                                   |
| Processes        | `process`, `child_process`, `cluster`, `worker_threads` | the current process, other processes, using several cores                                  |
| Security         | `crypto`                                                | hashes, HMAC, random values, encryption, signatures                                        |
| URLs and text    | `url`, `querystring`, `string_decoder`                  | parse and build URLs and query strings                                                     |
| Testing          | `assert`, `test`                                        | assertions and a built-in test runner                                                      |
| Diagnostics      | `console`, `perf_hooks`, `inspector`, `v8`              | logging, performance measurements, debugging                                               |

Newer additions include a built-in test runner (`node:test`), `node:sqlite` and the web-standard APIs (`fetch`, `URL`, `AbortController`, `TextEncoder`) available as globals.

## A small example

```js
const path = require("node:path");
const fs = require("node:fs/promises");
const crypto = require("node:crypto");

async function hashFile(relativePath) {
  const file = path.join(__dirname, relativePath);
  const content = await fs.readFile(file, "utf8");
  return crypto.createHash("sha256").update(content).digest("hex");
}
```

And a web server with nothing but the standard library:

```js
const http = require("node:http");

http
  .createServer((request, response) => {
    response.end("hello");
  })
  .listen(3000);
```

## Stability

Each part of the Node.js documentation is marked with a stability index. **Stable** (2) features are compatible with the npm ecosystem and safe for production. **Experimental** (1) features can change or disappear in any release and are not recommended for production. **Deprecated** (0) features may emit warnings. Check this before relying on a newer module.

## Core module or npm package?

Prefer the core module when it does the job (`node:crypto`, `node:path`, `node:test`, the global `fetch`): it needs no installation, no updates, and no security review of a dependency. Reach for an npm package when you need more than the standard library gives, for example a web framework such as Express on top of `http`.

## References

- [Node.js API documentation](https://nodejs.org/api/)
- [Modules: CommonJS modules, core modules (Node.js documentation)](https://nodejs.org/api/modules.html)
- [About this documentation: stability index (Node.js documentation)](https://nodejs.org/api/documentation.html)
