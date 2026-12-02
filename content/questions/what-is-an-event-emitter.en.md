---
slug: what-is-an-event-emitter
language: en
title: What is an event emitter?
label: Event emitter
difficulty: medium
tags: [node, event-emitter, asynchronous]
verified: 2026-12-02
---

An event emitter is an object that lets other code subscribe to named events and then calls those subscribers when the event happens. In Node.js it is the `EventEmitter` class from the `node:events` module, and a large part of Node's core API is built on it: HTTP servers, streams and sockets are all event emitters.

## The idea

It is the observer pattern: one side emits an event ("data arrived", "connection closed"), and any number of listeners react, without the emitter knowing who they are. The listeners are plain functions attached to an event name.

```js
const EventEmitter = require("node:events");

const emitter = new EventEmitter();

emitter.on("data", (chunk) => console.log("got", chunk));
emitter.once("data", () => console.log("first data only"));

emitter.emit("data", "a"); // runs both listeners
emitter.emit("data", "b"); // runs only the first one
```

## The main methods

| Method                                   | What it does                                                                                        |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `on(name, listener)` / `addListener`     | runs the listener every time the event is emitted                                                   |
| `once(name, listener)`                   | runs the listener at most once, then removes it                                                     |
| `emit(name, ...args)`                    | runs the listeners with the arguments; returns `true` if the event had listeners and `false` if not |
| `off(name, listener)` / `removeListener` | removes a listener                                                                                  |
| `listenerCount(name)`                    | how many listeners the event has                                                                    |

## Listeners run synchronously, in order

`emit()` calls the listeners **synchronously**, in the order they were registered, and ignores what they return. Nothing is asynchronous unless a listener schedules it (for example with `setImmediate()` or `process.nextTick()`).

```js
emitter.on("sync", () => console.log("listener runs"));
console.log("before emit");
emitter.emit("sync");
console.log("after emit"); // printed after "listener runs"
```

## The special `error` event

If an emitter emits `"error"` and nobody is listening for it, Node throws the error, prints the stack trace and the process exits. So always add an `error` listener to any emitter that can fail:

```js
emitter.on("error", (error) => console.error("handled:", error.message));
emitter.emit("error", new Error("oops")); // handled instead of crashing
```

## Things to watch

- **Memory leaks:** by default Node prints a warning when more than 10 listeners are added for one event, as a hint that you may be adding listeners without removing them. It is a warning, not a limit; you can change it with `setMaxListeners()`.
- **`this` in listeners:** in a regular `function` listener, `this` is the emitter; an arrow function does not bind `this`.
- **Extending it:** you usually make your own class `extends EventEmitter` so that it can emit events about its own work.
- **`newListener`:** the emitter fires a `newListener` event before adding each listener, which lets you react to subscriptions.

## References

- [Events (Node.js documentation)](https://nodejs.org/api/events.html)
