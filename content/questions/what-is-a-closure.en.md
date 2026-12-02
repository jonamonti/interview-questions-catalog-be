---
slug: what-is-a-closure
language: en
title: What is a closure?
label: Closures
difficulty: medium
tags: [javascript, closure, scope]
verified: 2026-12-02
---

A closure is a function bundled together with the variables of the scope where it was created. Because of that, the function can keep reading and updating those variables even after the outer function has returned. JavaScript creates a closure every time a function is created.

## Lexical scoping

The idea rests on lexical scoping: a function can see the variables of the scopes around where it is **written**, not where it is called. A closure is that same rule in action, extended in time: the inner function holds on to the variables it uses, so they stay alive as long as the function does.

```js
function makeCounter() {
  let count = 0; // belongs to this call of makeCounter

  return {
    increment: () => ++count,
    current: () => count,
  };
}

const first = makeCounter();
first.increment();
first.increment();

const second = makeCounter();
second.increment();

console.log(first.current()); // 2
console.log(second.current()); // 1: every call creates its own independent count
console.log(typeof first.count); // "undefined": count cannot be reached from outside
```

`makeCounter` has already returned, yet `increment` and `current` still use `count`. That variable is private: the only way to reach it is through the functions that closed over it.

## What closures are used for

- **Data privacy:** closures let you emulate private variables and methods. The module pattern wraps private state in a function and returns only the public functions, as `makeCounter` does above. Each call creates a separate private state.
- **Function factories:** an outer function takes a parameter and returns a specialized function that remembers it.

```js
const add = (x) => (y) => x + y;
const addFive = add(5);
console.log(addFive(3)); // 8
```

- **Callbacks and event handlers:** a callback keeps access to the variables around where it was written, which is why it can use data from the code that registered it.

## The classic gotcha: closures in loops

With `var` there is a single variable for the whole function, so closures created in a loop all share it, and by the time they run it holds its final value. With `let` (or `const`) each iteration gets its own variable:

```js
const withVar = [];
for (var i = 0; i < 3; i++) withVar.push(() => i);
console.log(withVar.map((f) => f())); // [3, 3, 3]

const withLet = [];
for (let j = 0; j < 3; j++) withLet.push(() => j);
console.log(withLet.map((f) => f())); // [0, 1, 2]
```

Other fixes that were used before `let` existed are a function factory or an immediately invoked function wrapped around the loop body.

## Performance and memory

Every function instance carries its own closure and scope, so creating functions unnecessarily costs time and memory. When you build many objects, it is usually better to put the methods on the prototype, so all the instances share one copy, than to define them inside the constructor so each object gets its own. A closure also keeps its variables from being garbage collected as long as the function is reachable, so avoid holding on to large data you no longer need.

## References

- [Closures (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)
