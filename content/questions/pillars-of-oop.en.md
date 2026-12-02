---
slug: pillars-of-oop
language: en
title: What are the pillars of object-oriented programming (OOP)?
label: OOP pillars
difficulty: easy
tags: [oop, software-design, javascript]
verified: 2026-12-02
---

Object-oriented programming (OOP) models a program as a collection of **objects**, where each object holds data and the methods that work on it, offers a public interface to the rest of the code, and keeps its internal state to itself. The four pillars usually quoted are **encapsulation**, **abstraction**, **inheritance** and **polymorphism**.

## Classes and objects first

A **class** is a template that lists the data and methods that every object of that type has. A **constructor** sets up each new object, and calling it with `new` creates an **instance**. The pillars are about how you design those classes.

## 1. Encapsulation

An object keeps its internal state **private** and exposes only a public interface. The implementation can change without breaking the code that uses the object, and the object can protect its own rules, because nobody can put it in an invalid state from outside.

```js
class Account {
  #balance = 0; // private: only code inside the class can touch it

  deposit(amount) {
    if (amount <= 0) throw new Error("positive only");
    this.#balance += amount;
  }

  get balance() {
    return this.#balance;
  }
}

const account = new Account();
account.deposit(50);
console.log(account.balance); // 50
// account.#balance           // SyntaxError: private field, cannot be read outside the class
```

Some languages enforce privacy with a `private` keyword; in JavaScript, `#name` fields are truly private, and a leading underscore is only a convention.

## 2. Abstraction

Hiding the technical details behind a simpler interface, so users of a class deal with what it does, not how it does it. It manages complexity: code that uses the class is simpler, there is less duplication, and the internal implementation can be changed without affecting its users. Abstraction is also what interfaces and abstract classes express: a contract that says what an object can do.

```js
// The caller only knows "save"; whether it goes to Postgres, a file
// or memory is hidden behind the interface
class OrderService {
  constructor(repository) {
    this.repository = repository;
  }
  place(order) {
    return this.repository.save(order);
  }
}
```

## 3. Inheritance

A class (the subclass) can derive from another (the superclass) and reuse its data and methods, adding or changing what it needs. It models "is a" relationships (a `Professor` is a `Person`) and avoids repeating shared code.

```js
class Shape {
  describe() {
    return `${this.constructor.name} with area ${this.area()}`;
  }
}

class Circle extends Shape {
  constructor(radius) {
    super();
    this.radius = radius;
  }
  area() {
    return Math.round(Math.PI * this.radius ** 2);
  }
}
```

In JavaScript, inheritance works through the prototype chain: an object hands to its prototype what it does not have itself, so it behaves more like delegation than like copying. The `class` syntax is built on that same model.

## 4. Polymorphism

The same method name can have different implementations in different classes, and code can call it without knowing which class the object is. A subclass that replaces the version in its superclass **overrides** it.

```js
class Square extends Shape {
  constructor(side) {
    super();
    this.side = side;
  }
  area() {
    return this.side ** 2;
  }
}

for (const shape of [new Circle(2), new Square(3)]) {
  console.log(shape.describe());
}
// Circle with area 13
// Square with area 9
```

The loop does not care which kind of shape it has: each one answers `area()` in its own way.

## Why these ideas matter

They help you build code that is modular (small pieces with clear responsibilities), that hides what should be hidden, that reuses what is shared, and that can be extended with new types without rewriting the code that uses them. They also come with a warning: deep inheritance hierarchies get rigid, so many designs prefer **composition** (building objects from other objects) over inheritance when the relationship is not truly "is a". The SOLID principles are guidelines for using these pillars well.

## References

- [Object-oriented programming (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Advanced_JavaScript_objects/Object-oriented_programming)
- [Abstraction (MDN Web Docs glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Abstraction)
- [Object-oriented programming concepts (Oracle Java Tutorials)](https://docs.oracle.com/javase/tutorial/java/concepts/index.html)
