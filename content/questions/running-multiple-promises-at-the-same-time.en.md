---
slug: running-multiple-promises-at-the-same-time
language: en
title: How can you run multiple promises at the same time?
label: Parallel promises
difficulty: medium
tags: [javascript, promise, concurrency]
verified: 2026-12-02
---

Start all the operations first, without waiting for each one, and then wait for them together with `Promise.all()` (or one of its siblings: `allSettled`, `any`, `race`). A promise starts working the moment it is created, so what makes them run "at the same time" is creating them all before you `await`.

## The mistake that makes them run one after another

Awaiting inside a loop, or one after another, makes each operation wait for the previous one:

```js
const wait = (ms, value) =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

// Sequential: about 300 ms
const a = await wait(100, "a");
const b = await wait(100, "b");
const c = await wait(100, "c");

// Parallel: about 100 ms
const [x, y, z] = await Promise.all([
  wait(100, "a"),
  wait(100, "b"),
  wait(100, "c"),
]);
```

The same applies to a list of items:

```js
// Parallel: all requests start now
const users = await Promise.all(ids.map((id) => fetchUser(id)));
```

`Promise.all` returns the results **in the same order as the input**, no matter which promise finishes first. Note that `array.forEach(async (item) => ...)` does not work for this: `forEach` ignores the promises, so nothing waits for them. Use `map` and `Promise.all`.

## Which method to use

| Method               | Waits for            | Result                                          | Use it when                                               |
| -------------------- | -------------------- | ----------------------------------------------- | --------------------------------------------------------- |
| `Promise.all`        | all to fulfill       | array of values; rejects as soon as one rejects | you need every result, and one failure means failure      |
| `Promise.allSettled` | all to settle        | array of `{ status, value / reason }`           | you want every outcome, even failures                     |
| `Promise.any`        | the first to fulfill | that value; rejects only if all reject          | any successful one will do (for example, several mirrors) |
| `Promise.race`       | the first to settle  | that outcome, fulfilled or rejected             | the fastest answer wins, for example a timeout            |

```js
// Keep going even if some fail
const results = await Promise.allSettled([fetchA(), fetchB(), fetchC()]);
const failures = results.filter((result) => result.status === "rejected");

// A timeout around a slow operation
const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), ms),
    ),
  ]);
```

## What "at the same time" really means

JavaScript runs your code on one thread. The operations overlap only because the **waiting** (network, disk, timers) happens outside your code, so while one request is in flight, another can be started. For CPU-heavy work this does not help: use worker threads or child processes for that.

## Things to watch

- **Do not start too many at once.** Firing thousands of requests together can overload the other side, hit rate limits or exhaust memory. Process large lists in batches, or use a small helper (or a library) that limits how many run concurrently.
- **Handle errors.** With `Promise.all`, one rejection rejects the whole thing, so wrap the call in `try`/`catch`, or use `allSettled` if partial results are useful.
- **Dependencies between steps:** if step B needs the result of step A, they cannot run in parallel. Start independent steps together and keep the dependent ones in order.

## References

- [Promise (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)
- [Using promises (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
