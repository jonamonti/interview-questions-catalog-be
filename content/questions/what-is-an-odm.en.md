---
slug: what-is-an-odm
language: en
title: What is an ODM?
label: ODM
difficulty: easy
tags: [database, odm, mongodb]
verified: 2026-12-02
---

An ODM (Object Document Mapper, also called Object Data Modeling) is the equivalent of an ORM for document databases such as MongoDB. It is a library that maps the documents in a collection to objects in your code, and it usually adds schemas, validation and hooks on top.

## Documents instead of rows

A document database stores data as self-describing documents, usually JSON-like field and value pairs, grouped in collections. A document can contain nested objects and arrays, so data that a relational database would spread across several tables (a user, their likes, their businesses) can live in a single document and be read with one query. Documents in the same collection do not have to share the same fields.

Because documents already look like the objects of most programming languages, the gap that an ORM bridges for relational data is smaller here. So why use an ODM?

## What an ODM adds

MongoDB itself accepts any valid BSON document your application sends. That flexibility is useful, but most applications still want some structure. An ODM lets you describe that structure in your application code:

- **Schemas:** the fields of a document, their types and their defaults.
- **Models:** built from a schema, they are what you use to create, query, update and delete documents in the matching collection.
- **Validation:** required fields, minimum and maximum values, string lengths, allowed values and custom rules, checked before the data is written.
- **Hooks (middleware):** functions that run before or after operations, such as before a document is saved.
- **Query building and references:** a fluent API to build queries, and a way to reference documents in other collections.

## Example with Mongoose

Mongoose is a widely used ODM for MongoDB and Node.js. You define a schema, compile it into a model, and use the model:

```ts
import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
  title: { type: String, required: true, maxLength: 200 },
  difficulty: {
    type: String,
    enum: ["easy", "medium", "hard"],
    default: "medium",
  },
  tags: [String],
});

const Question = mongoose.model("Question", questionSchema);

await Question.create({ title: "What is a closure?", tags: ["javascript"] });
const hard = await Question.find({ difficulty: "hard" });
```

A hook that runs before every `save()`:

```ts
questionSchema.pre("save", function () {
  this.title = this.title.trim();
});
```

## ODM versus ORM

|                    | ORM                                      | ODM                                                      |
| ------------------ | ---------------------------------------- | -------------------------------------------------------- |
| Works with         | relational databases (tables, rows)      | document databases (collections, documents)              |
| Structure lives in | the database schema (the ORM mirrors it) | the application code (the database accepts any document) |
| Related data       | joins across tables                      | embedding documents, or references between collections   |

The idea is the same: work with objects in your code instead of talking to the database in its own language.

## Trade-offs to know

- **The rules only apply to writes that go through the ODM.** The server does not know your Mongoose schema. Another application or a tool that writes to the same collection can bypass it. For enforcement on the server, MongoDB has its own schema validation.
- **Some operations skip validation by default.** In Mongoose, update operations such as `updateOne` or `findOneAndUpdate` only run validators when you pass `runValidators: true`.
- **You must define schemas before using a collection.** That brings consistency, but you lose some flexibility, and changing the shape of your data means updating the schemas too.
- **References are not joins.** Mongoose's `populate()` replaces references with documents by running more queries. MongoDB's `$lookup` stage does something like a left outer join in one aggregation pipeline. Which is better depends on data size, indexes and the query.

## A note on the name

The acronym is used with two expansions: "Object Document Mapper" and "Object Data Modeling". MongoDB's own documentation calls Mongoose an Object Data Modeling library. They mean the same kind of tool.

## References

- [Mongoose integration (MongoDB Node.js driver documentation)](https://www.mongodb.com/docs/drivers/node/current/integrations/mongoose/)
- [What is a document database? (MongoDB)](https://www.mongodb.com/resources/basics/databases/document-databases)
- [Schemas (Mongoose documentation)](https://mongoosejs.com/docs/guide.html)
- [SchemaTypes (Mongoose documentation)](https://mongoosejs.com/docs/schematypes.html)
- [Validation (Mongoose documentation)](https://mongoosejs.com/docs/validation.html)
- [Middleware (Mongoose documentation)](https://mongoosejs.com/docs/middleware.html)
