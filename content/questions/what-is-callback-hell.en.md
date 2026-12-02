---
slug: what-is-callback-hell
language: en
title: What is "callback hell"?
label: Callback hell
difficulty: medium
tags: [javascript, callback, asynchronous]
verified: 2026-12-02
---

"Callback hell" (also called the pyramid of doom) is what asynchronous code looks like when every step is nested inside the callback of the previous step. The code drifts to the right in a pyramid shape, becomes hard to read, and makes error handling and changes painful.

## How it happens

Asynchronous operations (reading a file, a database query, a network call) finish later, so the code that depends on their result has to go inside a callback. When each step needs the result of the one before, the nesting grows with every step:

```js
getUser(userId, (error, user) => {
  if (error) return handle(error);
  getOrders(user.id, (error, orders) => {
    if (error) return handle(error);
    getInvoice(orders[0].id, (error, invoice) => {
      if (error) return handle(error);
      sendEmail(user.email, invoice, (error) => {
        if (error) return handle(error);
        console.log("Done");
      });
    });
  });
});
```

The problems are readability (the flow is hidden in the indentation), repeated error handling in every level, and the difficulty of reusing or testing any single step.

## How to avoid it

Callbackhell.com, a well-known write-up on the subject, recommends three habits that work even before promises:

1. **Keep the code shallow:** give each anonymous callback a name and move it to the top level of the file. Function declarations are hoisted, so you can put the helpers below the main flow.
2. **Modularize:** split the code into small modules that do one thing each, and export them.
3. **Handle every error:** use the error-first convention (the error is the first argument) so it is hard to ignore, and use a linter to catch unhandled errors.

Applying the first habit to the example above:

```js
function onUser(error, user) {
  if (error) return handle(error);
  getOrders(user.id, onOrders);
}
function onOrders(error, orders) {
  if (error) return handle(error);
  getInvoice(orders[0].id, onInvoice);
}
function onInvoice(error, invoice) {
  if (error) return handle(error);
  sendEmail(invoice.email, invoice, onSent);
}
function onSent(error) {
  if (error) return handle(error);
  console.log("Done");
}

getUser(userId, onUser);
```

## The modern fix: promises and async/await

Promises let you chain steps flat instead of nesting them. A promise chain stays one level deep, and an error thrown anywhere skips ahead to the next `.catch()`:

```js
getUser(userId)
  .then((user) => getOrders(user.id))
  .then((orders) => getInvoice(orders[0].id))
  .then((invoice) => sendEmail(invoice))
  .catch(handle);
```

`async`/`await` is built on promises and reads like synchronous code, with `try`/`catch` for errors:

```js
async function run(userId) {
  try {
    const user = await getUser(userId);
    const orders = await getOrders(user.id);
    const invoice = await getInvoice(orders[0].id);
    await sendEmail(invoice);
  } catch (error) {
    handle(error);
  }
}
```

One caution when using promises: a handler must `return` any promise it starts. Otherwise the promise is "floating" and the next step runs before it has finished.

## References

- [Callback Hell](http://callbackhell.com/)
- [Using promises (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
- [Callback function (MDN Web Docs glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Callback_function)
