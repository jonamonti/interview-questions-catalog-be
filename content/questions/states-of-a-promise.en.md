---
slug: states-of-a-promise
language: en
title: What are the states of a promise?
label: Promise states
difficulty: easy
tags: [javascript, promise, asynchronous]
verified: 2026-12-02
---

A promise is always in one of three states: **pending** (the initial state, neither finished nor failed), **fulfilled** (the operation completed successfully, with a value) or **rejected** (the operation failed, with a reason). A promise that is fulfilled or rejected is called **settled**, and once it is settled its state never changes again.

## The three states

| State     | Meaning                                            | How it gets there                                                                           |
| --------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| pending   | the work is still running                          | a new promise starts here                                                                   |
| fulfilled | it finished successfully and holds a value         | `resolve(value)` is called                                                                  |
| rejected  | it failed and holds a reason (normally an `Error`) | `reject(reason)` is called, or an error is thrown in the executor or in a `.then()` handler |

```js
const promise = new Promise((resolve) => setTimeout(() => resolve("done"), 10));
console.log(promise); // Promise { <pending> }

promise.then(() => console.log(promise)); // Promise { 'done' } (fulfilled)

const failed = Promise.reject(new Error("nope"));
failed.catch(() => {});
console.log(failed); // Promise { <rejected> Error: nope ... }
```

## Settled is not the same as resolved

"Settled" means fulfilled or rejected. "Resolved" is a looser term: a promise is resolved when it is settled, or when it has been locked in to follow another promise. A resolved promise can still be pending. If you resolve an outer promise with an inner promise that takes a second to fulfill, the outer one is already resolved (calling `resolve` or `reject` again does nothing) but it is still pending until the inner promise fulfills.

## How you react to each state

- `.then(onFulfilled)` runs when the promise is fulfilled, and receives the value.
- `.catch(onRejected)` runs when it is rejected, and receives the reason. It is shorthand for `.then(null, onRejected)`.
- `.finally(onSettled)` runs when it is settled, either way, without receiving the value or the reason.

Each of these returns a **new** promise, so you can chain them. An error thrown in one step skips ahead to the next `.catch()`. If a rejection is never handled, Node.js emits an `unhandledRejection` event (and browsers an `unhandledrejection` event).

`async`/`await` works on the same states: `await` waits while the promise is pending, gives you the value when it is fulfilled, and throws the reason when it is rejected, which you catch with `try`/`catch`.

## Why it matters

Because a settled promise never changes, you can attach handlers to it at any time, even after it settled, and they will still run with the same value. And because the states are explicit, you can combine promises predictably with `Promise.all`, `Promise.allSettled`, `Promise.any` and `Promise.race`.

## References

- [Promise (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)
- [Using promises (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
