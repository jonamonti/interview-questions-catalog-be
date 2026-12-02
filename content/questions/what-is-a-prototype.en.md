---
slug: what-is-a-prototype
language: en
title: What is a prototype?
label: Prototypes
difficulty: medium
tags: [javascript, prototype, inheritance]
verified: 2026-12-02
---

In JavaScript, every object has a hidden link to another object called its **prototype**. When you read a property that the object does not have, JavaScript looks for it in the prototype, then in the prototype's prototype, and so on. That chain of links is the **prototype chain**, and it is how JavaScript implements inheritance.

## Property lookup

When you read `obj.name`, the engine checks `obj` itself first. If the property is not there, it checks `obj`'s prototype, then that object's prototype, until it finds the property or reaches the end of the chain, where the link is `null`. If it never finds it, the result is `undefined`. A property on a closer object hides one with the same name further up the chain (shadowing).

```js
const o = { a: 1, b: 2, __proto__: { b: 3, c: 4 } };
o.a; // 1  (own property)
o.b; // 2  (own property hides the prototype's b)
o.c; // 4  (inherited from the prototype)
o.d; // undefined (not found anywhere in the chain)
```

Ordinary objects normally have `Object.prototype` at the end of their chain, which is why every object has methods such as `toString` and `hasOwnProperty`.

## Two things that look alike: `[[Prototype]]` and `.prototype`

- **`[[Prototype]]`** is the internal link that every object has. You read it with `Object.getPrototypeOf(obj)` and change it with `Object.setPrototypeOf(obj, proto)`. The older `__proto__` accessor does the same, but it is deprecated, so prefer those two functions.
- **`.prototype`** is an ordinary property that only functions have. It is the object that becomes the `[[Prototype]]` of every object created when the function is called with `new`.

```js
function Box(value) {
  this.value = value;
}
Box.prototype.getValue = function () {
  return this.value;
};

const box = new Box(1);
Object.getPrototypeOf(box) === Box.prototype; // true
box.getValue(); // 1
Object.hasOwn(box, "value"); // true: it lives on the object
Object.hasOwn(box, "getValue"); // false: it is found through the prototype
```

Putting methods on `Box.prototype` means all the instances share one copy of each method, instead of every instance having its own copy. This is why methods are usually kept on the prototype and not defined inside the constructor.

## Classes are syntax over prototypes

The `class` syntax does not add a different inheritance model. `extends` links the prototypes, so lookup works the same way:

```js
class Animal {
  speak() {
    return "...";
  }
}
class Dog extends Animal {
  speak() {
    return "woof";
  }
}

Object.getPrototypeOf(Dog.prototype) === Animal.prototype; // true
new Dog().speak(); // "woof"
```

## Creating objects with a chosen prototype

`Object.create(proto)` makes a new object whose prototype is `proto`. `Object.create(null)` makes an object with no prototype at all, so it has no inherited methods (not even `toString`), which is useful for objects used as plain dictionaries.

## Own and inherited properties

An own property lives on the object itself; an inherited one comes from somewhere in the chain. `Object.hasOwn(obj, key)` checks only own properties. Be careful that `obj.key === undefined` does not tell you whether the property exists (it can exist with the value `undefined`), and that `for...in` also walks inherited enumerable properties.

## References

- [Inheritance and the prototype chain (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain)
- [Closures: performance considerations, methods on the prototype (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)
