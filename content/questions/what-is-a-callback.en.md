---
slug: what-is-a-callback
language: en
title: What is a callback?
label: Callbacks
difficulty: easy
tags: [javascript, callback, asynchronous]
verified: 2026-12-02
---

A callback is a function that you pass as an argument to another function, so that the other function can call it later. The function that receives it decides when to run it and with which arguments. Callbacks are how JavaScript expresses "do this when that is finished".

## Synchronous and asynchronous callbacks

What matters is **when** the callback runs:

- A **synchronous** callback runs immediately, before the function that received it returns. The callbacks given to `Array.prototype.map()` and `forEach()` are examples.
- An **asynchronous** callback runs later, after some asynchronous work has finished. The callbacks given to `setTimeout()` and the handlers passed to `Promise.prototype.then()` are examples.

The timing changes what your code sees:

```js
let value = 1;

function doSyncly(callback) {
  callback(); // runs right now
}
doSyncly(() => {
  value = 2;
});
console.log(value); // 2

let other = 1;

function doAsyncly(callback) {
  setTimeout(callback, 0); // runs after the current code finishes
}
doAsyncly(() => {
  other = 2;
});
console.log(other); // 1: the callback has not run yet
```

## A typical example

```js
const fs = require("node:fs");

fs.readFile("notes.txt", "utf8", (error, text) => {
  if (error) {
    console.error("Could not read the file:", error.message);
    return;
  }
  console.log(text);
});

console.log("This line prints first");
```

`readFile` starts the work and returns at once. When the file has been read, Node calls the callback. In Node.js the convention is **error-first callbacks**: the first argument is the error (or `null`), and the result comes after it, so the error is hard to ignore.

## Why callbacks exist

JavaScript runs your code on one thread, so it cannot sit and wait for a file, a network request or a timer without freezing everything else. Instead you hand over a callback and keep going. The event loop calls it when the result is ready.

## Limitations

- **Nesting:** when each step depends on the previous one, callbacks end up inside callbacks, which is called callback hell (see that question).
- **Error handling:** every callback has to check for errors on its own, and an error thrown inside an asynchronous callback cannot be caught by a `try...catch` around the call that started it.
- **Control flow:** running steps in parallel, or in sequence, takes manual bookkeeping.

Promises and `async`/`await` were added to address these limits. They are built on the same idea: the code that runs after an asynchronous operation finishes.

## References

- [Callback function (MDN Web Docs glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Callback_function)
- [Using promises (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
- [Callback Hell](http://callbackhell.com/)
