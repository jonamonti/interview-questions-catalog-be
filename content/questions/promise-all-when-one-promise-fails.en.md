---
slug: promise-all-when-one-promise-fails
language: en
title: In Promise.all, what happens if one promise fails?
label: Promise.all fails
difficulty: medium
tags: [javascript, promise, error-handling]
verified: 2026-12-02
---

If any of the promises passed to `Promise.all()` rejects, the promise it returns **rejects immediately** with the reason of that first rejection. The results of the promises that had already fulfilled are thrown away, and `Promise.all` does not wait for the rest. This is called "fail fast".

```js
const wait = (ms, value, fail) =>
  new Promise((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error(value)) : resolve(value)), ms),
  );

try {
  await Promise.all([
    wait(10, "ok"),
    wait(20, "boom", true),
    wait(100, "late"),
  ]);
} catch (error) {
  console.log(error.message); // "boom", after about 20 ms, not 100 ms
}
```

## The details that are easy to miss

1. **You only get the first rejection.** If several promises reject, `Promise.all` rejects with the first reason, and the other reasons are not reported to you (they are handled internally, so Node does not print an "unhandled rejection" for them).
2. **You lose the successful results.** The promises that fulfilled are not returned. If you need them, `Promise.all` is the wrong tool.
3. **The other promises are not cancelled.** Promises have no way to be cancelled, and `Promise.all` does not remove the handlers it attached. The other operations keep running in the background, and their side effects still happen:

```js
const side = wait(150, "side effect done").then((value) => {
  console.log(value); // still prints, even though Promise.all already rejected
  return value;
});

await Promise.all([wait(20, "boom", true), side]).catch(() => {});
```

4. **Order of results.** When everything succeeds, the results come in the same order as the input array, not the order in which they finished.

## How to handle it

**Catch the error.** The rejection is an ordinary promise rejection, so use `try`/`catch` with `await`, or `.catch()`:

```js
try {
  const [user, orders] = await Promise.all([getUser(id), getOrders(id)]);
} catch (error) {
  // one of them failed; the other result is not available here
}
```

**Use `Promise.allSettled` when you want every outcome.** It never rejects: it waits for all the promises and gives you a result for each one.

```js
const results = await Promise.allSettled([getUser(id), getOrders(id)]);
// [
//   { status: "fulfilled", value: ... },
//   { status: "rejected", reason: Error }
// ]
```

**Handle each error inside, to keep going.** Catching inside each promise means the combined promise never rejects, and you decide what a failure looks like:

```js
const safe = (promise) => promise.catch((error) => ({ error }));
const results = await Promise.all(tasks.map((task) => safe(run(task))));
```

**Cancel the other work on purpose.** If the other operations should stop when one fails, give them an `AbortSignal` (for example the `signal` option of `fetch`) and abort it when the combined promise rejects:

```js
const controller = new AbortController();

const results = Promise.all([
  fetch("/a", { signal: controller.signal }),
  fetch("/b", { signal: controller.signal }),
]);

results.catch(() => controller.abort()); // cancel the other request
```

## When to use it

Use `Promise.all` when the steps are all required and one failure makes the whole result useless (loading a page that needs its user and its orders). Use `allSettled` when partial results are useful (a dashboard that can show what loaded), and `any` when one success is enough.

## References

- [Promise: concurrency methods and what happens to the other promises (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)
- [Using promises: error handling (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
