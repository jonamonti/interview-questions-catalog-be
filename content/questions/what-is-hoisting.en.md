---
slug: what-is-hoisting
language: en
title: What is hoisting?
label: Hoisting
difficulty: medium
tags: [javascript, hoisting, scope]
verified: 2026-12-02
---

Hoisting is the way JavaScript appears to move the declarations of functions, variables, classes and imports to the top of their scope before the code runs. In reality nothing is moved: the engine processes the declarations first and then runs the code, so a name can be used before the line where it is declared. What you can do with it depends on the kind of declaration.

## It is not a formal term

The word "hoisting" does not appear in the ECMAScript specification. It is a mental model for several different behaviors that MDN describes as:

1. **Value hoisting:** you can use the value before the declaration line.
2. **Declaration hoisting:** you can refer to the name before the declaration without a `ReferenceError`, but its value is `undefined`.
3. **Scope change:** the declaration changes how its scope behaves before the declaration line.
4. **Early side effects:** the declaration's effects happen before the rest of the code runs.

## How each declaration behaves

| Declaration                                    | Before the declaration line                                                   |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `function name() {}` (declaration)             | works fully: the function can be called                                       |
| `var`                                          | the name exists, with the value `undefined`                                   |
| `let`, `const`, `class`                        | `ReferenceError`: the name is in the temporal dead zone                       |
| function expression (`var f = function () {}`) | follows the `var` rule: `f` is `undefined`, so calling it gives a `TypeError` |
| `import`                                       | hoisted: it takes effect before the rest of the module runs                   |

```js
console.log(hello()); // "hi": the whole function is hoisted
function hello() {
  return "hi";
}

console.log(typeof a); // "undefined": var is hoisted, but not its value
var a = 1;

try {
  callMe(); // TypeError: callMe is not a function
} catch (error) {
  console.log(error.name);
}
var callMe = function () {};

try {
  new Point(); // ReferenceError: class is in the temporal dead zone
} catch (error) {
  console.log(error.name);
}
class Point {}
```

## `let`, `const` and the temporal dead zone

Some people say `let` and `const` are not hoisted, but the effect is still visible: their names are reserved for the **whole block**. Reading them before the line that declares them throws a `ReferenceError` (the temporal dead zone), and the code does not fall back to a variable with the same name in an outer scope:

```js
const x = 1;
{
  console.log(x); // ReferenceError: the inner x already exists in this block
  const x = 2;
}
```

## What is not hoisting

`var` is function-scoped, not block-scoped, so a `var` declared inside a block is visible after it. That is a scope rule, not hoisting, because you are not using the name before its declaration:

```js
{
  var inside = 1;
}
console.log(inside); // 1
```

## Practical advice

- Declare variables at the top of their scope, and use `const` and `let` so a mistake becomes an error instead of an `undefined`.
- Function declarations are hoisted, which lets you put helper functions below the code that uses them. Function expressions and arrow functions are not usable before their line.
- Never rely on using a `var` before its assignment: it hides bugs.

## References

- [Hoisting (MDN Web Docs glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Hoisting)
- [var (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/var)
- [let (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let)
