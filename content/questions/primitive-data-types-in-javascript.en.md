---
slug: primitive-data-types-in-javascript
language: en
title: What are the primitive data types in JavaScript?
label: Primitives
difficulty: easy
tags: [javascript, data-type, primitive]
verified: 2026-12-02
---

JavaScript has seven primitive data types: `string`, `number`, `bigint`, `boolean`, `undefined`, `symbol` and `null`. A primitive is a value that is not an object, has no properties or methods of its own, and cannot be changed. Everything else (objects, arrays, functions, dates) is an object.

## The seven primitives

| Type        | What it holds                                                            | Example             |
| ----------- | ------------------------------------------------------------------------ | ------------------- |
| `string`    | text                                                                     | `"hello"`           |
| `number`    | integers and decimals (64-bit floating point), plus `NaN` and `Infinity` | `42`, `3.14`        |
| `bigint`    | integers of any size                                                     | `9007199254740993n` |
| `boolean`   | true or false                                                            | `true`              |
| `undefined` | a variable that has not been given a value                               | `undefined`         |
| `symbol`    | a unique, immutable identifier, often used as a property key             | `Symbol("id")`      |
| `null`      | an intentional "no value"                                                | `null`              |

## Primitives are immutable and compared by value

You can never alter a primitive, only replace the value in a variable. Because of that, a primitive is copied by value when you assign it or pass it to a function, and two primitives are equal when their values are equal. Objects are different: two separate objects are never equal, even when they look the same, because variables hold a reference to the object.

```js
let name = "foo";
name.bar = 1; // silently ignored in sloppy mode (a TypeError in strict mode)
console.log(name.bar); // undefined

const a = "hi";
const b = "hi";
console.log(a === b); // true: compared by value
console.log({} === {}); // false: two different objects

function addBang(text) {
  text = text + "!"; // changes only the local copy
  return text;
}
let original = "hey";
addBang(original);
console.log(original); // "hey"
```

## "But strings have methods"

`"foo".includes("f")` works because JavaScript temporarily wraps the primitive in a wrapper object (`String`, `Number`, `Boolean`, and so on), calls the method on it and throws the wrapper away. This is called auto-boxing. It explains why `name.bar = 1` above is lost: the property was set on a temporary wrapper.

## Details worth knowing

- **`typeof`:** it returns the type name for every primitive (`"string"`, `"number"`, `"bigint"`, `"boolean"`, `"undefined"`, `"symbol"`), with one famous exception: `typeof null` is `"object"`. This is a bug from the first version of the language that was kept for backward compatibility. To check for `null`, compare directly with `value === null`.
- **`number` precision:** numbers are 64-bit floating point, so `0.1 + 0.2` is `0.30000000000000004`, and integers are only exact up to `Number.MAX_SAFE_INTEGER` (`9007199254740991`). For larger integers use `bigint`.
- **`undefined` vs `null`:** `undefined` normally means "no value was assigned yet" (an uninitialized variable, a missing property, a function that returns nothing). `null` is a value you assign on purpose to say "nothing here".
- **`symbol`:** every `Symbol()` is unique, even with the same description, which makes it useful for property keys that must never collide.

## References

- [Primitive (MDN Web Docs glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Primitive)
- [typeof (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof)
