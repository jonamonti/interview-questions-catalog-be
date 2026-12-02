---
slug: promise-methods-other-than-all
language: en
title: Explain the other methods of Promise, besides Promise.all
label: Promise methods
difficulty: medium
tags: [javascript, promise, asynchronous]
verified: 2026-12-02
---

Besides `Promise.all()`, the `Promise` object has three more methods for combining several promises (`allSettled`, `any`, `race`), three helpers for creating promises (`resolve`, `reject`, `withResolvers`), and the instance methods you chain on a promise (`then`, `catch`, `finally`).

## Combining promises

| Method                 | Fulfills when                       | Rejects when                          | Short-circuits?               | Empty iterable                   |
| ---------------------- | ----------------------------------- | ------------------------------------- | ----------------------------- | -------------------------------- |
| `Promise.all()`        | all fulfill                         | any rejects (with the first reason)   | yes, on the first rejection   | fulfills with `[]`               |
| `Promise.allSettled()` | all settle                          | never                                 | no, waits for all             | fulfills with `[]`               |
| `Promise.any()`        | any fulfills (with the first value) | all reject (with an `AggregateError`) | yes, on the first fulfillment | rejects with an `AggregateError` |
| `Promise.race()`       | the first to settle fulfills        | the first to settle rejects           | yes, on the first settlement  | stays pending forever            |

### `Promise.allSettled()`

Waits for every promise to finish, whatever happens, and fulfills with an array that describes each outcome. Use it when you want to know about every result, including the failures.

```js
const results = await Promise.allSettled([
  Promise.resolve("ok"),
  Promise.reject(new Error("bad")),
]);
// [
//   { status: "fulfilled", value: "ok" },
//   { status: "rejected", reason: Error: bad }
// ]
```

### `Promise.any()`

Fulfills with the value of the **first promise that fulfills**, and ignores the rejections. It only rejects if **all** the promises reject, and it does so with an `AggregateError` whose `errors` array holds every reason. Useful when any successful answer will do, such as asking several mirrors.

```js
const first = await Promise.any([slowServer(), fastServer(), brokenServer()]);

try {
  await Promise.any([
    Promise.reject(new Error("x")),
    Promise.reject(new Error("y")),
  ]);
} catch (error) {
  console.log(error.constructor.name); // "AggregateError"
  console.log(error.errors.map((e) => e.message)); // ["x", "y"]
}
```

### `Promise.race()`

Settles as soon as **the first promise settles**, with that promise's outcome, fulfilled or rejected. The classic use is a timeout:

```js
const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), ms),
    ),
  ]);
```

The difference with `any` is what counts as "first": `race` takes the first to **finish** (even with an error), `any` the first to **succeed**.

As with `all`, the promises that "lost" are not cancelled; they keep running. To stop the underlying work, use an `AbortSignal`.

## Creating promises

- **`Promise.resolve(value)`:** returns a promise resolved with the value. If the value is a thenable (an object with a `then` method), the new promise follows it.
- **`Promise.reject(reason)`:** returns a promise rejected with the reason.
- **`Promise.withResolvers()`:** returns an object with a new promise and its `resolve` and `reject` functions, so you can settle it from outside the constructor.

```js
const { promise, resolve } = Promise.withResolvers();
setTimeout(() => resolve("resolved later"), 10);
console.log(await promise); // "resolved later"
```

## The instance methods

- **`.then(onFulfilled, onRejected)`:** runs when the promise fulfills; returns a **new** promise, which is what makes chaining possible.
- **`.catch(onRejected)`:** shorthand for `.then(null, onRejected)`; handles a rejection.
- **`.finally(onSettled)`:** runs when the promise settles, either way, for cleanup. It receives no argument, and the original value or reason passes through.

```js
fetchUser()
  .then((user) => user.name)
  .catch((error) => "anonymous")
  .finally(() => hideSpinner());
```

## References

- [Promise (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)
- [Using promises (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
