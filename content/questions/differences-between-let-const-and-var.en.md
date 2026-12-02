---
slug: differences-between-let-const-and-var
language: en
title: Explain the differences between let, const and var
label: let, const, var
difficulty: medium
tags: [javascript, scope, hoisting]
verified: 2026-12-02
---

`var` is function-scoped, and you can use it before its declaration (it is `undefined` until the assignment runs). `let` and `const` are block-scoped and cannot be used before their declaration. `const` also cannot be reassigned, but that does not make the value it holds immutable.

## At a glance

|                                                               | `var`                         | `let`                                 | `const`                               |
| ------------------------------------------------------------- | ----------------------------- | ------------------------------------- | ------------------------------------- |
| Scope                                                         | function (or module / global) | block                                 | block                                 |
| Used before its declaration                                   | `undefined`                   | `ReferenceError` (temporal dead zone) | `ReferenceError` (temporal dead zone) |
| Redeclared in the same scope                                  | allowed                       | `SyntaxError`                         | `SyntaxError`                         |
| Reassigned                                                    | yes                           | yes                                   | no (`TypeError`)                      |
| Needs an initial value                                        | no                            | no                                    | yes                                   |
| Property of the global object (top level of a classic script) | yes                           | no                                    | no                                    |

## Scope

A `var` belongs to the nearest enclosing function (or to the module or global scope when there is no function). Blocks such as `if`, `for` and `try...catch` do not create a scope for it, so it leaks out of them. A `let` or `const` belongs to the nearest enclosing block.

```js
if (true) {
  var a = 1;
  let b = 2;
}
console.log(a); // 1: var leaked out of the block
console.log(typeof b); // "undefined": b only existed inside the block
```

An inner `let` or `const` with the same name as an outer variable is a different variable (it shadows the outer one) and does not change it.

## Hoisting and the temporal dead zone

Declarations are processed before the code runs. A `var` is available from the start of its scope, with the value `undefined` until the assignment is reached:

```js
console.log(v); // undefined
var v = 5;
```

A `let` or `const` exists in its block from the start too, but it cannot be touched until the line that declares it runs. The time in between is the temporal dead zone (TDZ), and reading the variable there throws:

```js
console.log(l); // ReferenceError: Cannot access 'l' before initialization
let l = 1;
```

Even `typeof` throws for a variable in its TDZ, unlike `typeof` on a name that was never declared, which returns `"undefined"`. The TDZ depends on the order in which code runs, not on where it is written. A function can mention a `let` variable that is declared below it, and it works as long as it is called after that line has run:

```js
function readLater() {
  return later;
}
let later = "ok";
console.log(readLater()); // "ok"
```

## Redeclaration

`var` lets you declare the same name again in the same scope, even in strict mode, and a repeated declaration without a value does not reset the variable. `let` and `const` do not: redeclaring a name in the same scope is a `SyntaxError`, and so is mixing them with `var` for the same name in the same scope.

## `const`: the binding is constant, not the value

A `const` must be given a value when it is declared (`const x;` is a `SyntaxError`), and you cannot assign to it again. What it protects is the binding, not what the value contains:

```js
const user = { name: "Ada" };
user.name = "Grace"; // allowed: the object was changed, not the binding
user = {}; // TypeError: Assignment to constant variable.
```

The same applies to arrays (`push` works, reassigning does not). To stop an object's properties from being changed, use `Object.freeze()`. It is shallow: nested objects stay mutable unless you freeze them too, and in sloppy mode a write to a frozen object is silently ignored, while in strict mode it throws a `TypeError`.

## Loops and closures

Because `var` has one variable for the whole function, closures created in a loop all share it. With `let` (or `const`), each iteration gets its own variable:

```js
const withVar = [];
for (var i = 0; i < 3; i++) withVar.push(() => i);
console.log(withVar.map((f) => f())); // [3, 3, 3]

const withLet = [];
for (let j = 0; j < 3; j++) withLet.push(() => j);
console.log(withLet.map((f) => f())); // [0, 1, 2]
```

Before `let` existed, this was solved with a function factory or an immediately invoked function. They still work, but you rarely need them now.

## The global object and accidental globals

At the top level of a classic script (a `<script>` in a browser), a `var` becomes a property of `globalThis`, while `let` and `const` do not. In ES modules and CommonJS (Node), top-level variables stay inside the module whichever keyword you use.

In sloppy mode, `var x = y = 1` declares `x` but silently creates a global `y`. In strict mode it throws a `ReferenceError`.

## What to use

Use `const` by default, and `let` for variables you really need to reassign (counters, accumulators). Avoid `var` in new code: its function scope, its leaking out of blocks and its hoisting to `undefined` are a common source of bugs. MDN recommends `const` whenever a variable is not reassigned.

## References

- [let (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let)
- [const (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const)
- [var (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/var)
- [Closures: creating closures in loops (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)
- [Object.freeze() (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze)
