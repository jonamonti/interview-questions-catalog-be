---
slug: what-is-the-event-loop
language: en
title: What is the event loop?
label: Event loop
difficulty: hard
tags: [javascript, node, event-loop, asynchronous]
verified: 2026-12-02
---

The event loop is the mechanism that lets JavaScript do non-blocking work even though it runs your code on a single thread. While an operation such as a network request, a file read or a timer is in progress, the thread stays free to run other code. When the operation finishes, its callback is put in a queue, and the event loop runs it as soon as the thread is free.

## The runtime model

A JavaScript environment has three parts:

- **The call stack:** where function calls are tracked. A call pushes a frame, a return pops it.
- **The heap:** where objects live.
- **Queues of waiting callbacks:** the event loop takes the next one only when the call stack is empty.

Code runs **to completion**: once a piece of code starts, nothing can interrupt it until it finishes. That makes the code easy to reason about, but it also means a long computation freezes everything else, including timers, requests and (in a browser) the page. This is what "do not block the event loop" means.

## Tasks and microtasks

There are two kinds of queued work:

- **Microtasks:** promise reactions (`.then()` callbacks, the code after an `await`) and `queueMicrotask()`.
- **Tasks:** timers, I/O callbacks and UI events.

After each task, and after the main script, the whole microtask queue is drained before the next task starts. So promise callbacks always run before the next timer callback, even a `setTimeout(..., 0)`:

```js
console.log("sync 1");
setTimeout(() => console.log("timeout"), 0);
Promise.resolve().then(() => console.log("promise"));
console.log("sync 2");
// sync 1, sync 2, promise, timeout
```

The delay of a timer is a minimum, not a promise: the callback also has to wait for the current code and the microtasks to finish.

## The phases in Node.js

Node's event loop (implemented by the libuv library) goes round these phases, each with its own queue:

1. **Timers:** callbacks of `setTimeout()` and `setInterval()` whose time has come.
2. **Pending callbacks:** some deferred system callbacks, such as certain TCP errors.
3. **Idle, prepare:** used only internally.
4. **Poll:** retrieves new I/O events and runs most I/O callbacks. It can wait here when there is nothing else to do, unless a timer is due or `setImmediate()` callbacks are waiting.
5. **Check:** runs `setImmediate()` callbacks, right after the poll phase.
6. **Close callbacks:** things like the `close` event of a socket that was destroyed.

`process.nextTick()` is not a phase. Its queue is drained after the current operation, before the event loop continues, and then the promise microtasks run. In a CommonJS script that order is `nextTick`, then promises; in an ES module the promise callbacks run before `nextTick`.

```js
setTimeout(() => console.log("timeout"), 0);
setImmediate(() => console.log("immediate"));
process.nextTick(() => console.log("nextTick"));
Promise.resolve().then(() => console.log("promise"));
console.log("sync");
// sync, nextTick, promise, then timeout and immediate
```

## `setTimeout` versus `setImmediate`

From the main module their order is **not guaranteed**, because it depends on how fast the process starts. Inside an I/O callback, `setImmediate()` always runs first, because the loop goes from the poll phase straight to the check phase:

```js
const fs = require("node:fs");

fs.readFile(__filename, () => {
  setTimeout(() => console.log("timeout"), 0);
  setImmediate(() => console.log("immediate"));
  // always: immediate, then timeout
});
```

## Who does the actual work

JavaScript callbacks and non-blocking I/O are handled by the single event loop thread, and Node hands operations to the operating system when it can. Work that has no non-blocking system API goes to a **worker pool** inside libuv: most `fs` functions, `crypto` functions such as `pbkdf2` and `scrypt`, `zlib`, and `dns.lookup`.

## Keeping the loop free

- Use the asynchronous versions of APIs on a server, not the `Sync` ones (`readFileSync`, `execSync`, `pbkdf2Sync`).
- Be careful with expensive synchronous work: long loops, `JSON.parse` of huge input, and regular expressions that backtrack heavily on crafted input.
- Split long CPU work into small chunks that yield between steps (for example scheduling the next chunk with `setImmediate`), or move it to a worker thread or a child process.
- Do not call `process.nextTick()` recursively: the nextTick queue is drained completely first, so it can starve I/O.

## References

- [The Node.js event loop (Node.js documentation)](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)
- [Don't block the event loop (Node.js documentation)](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop)
- [process.nextTick() and queueMicrotask() (Node.js documentation)](https://nodejs.org/api/process.html#when-to-use-queuemicrotask-vs-processnexttick)
- [The event loop (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop)
