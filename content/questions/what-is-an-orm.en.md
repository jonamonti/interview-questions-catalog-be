---
slug: what-is-an-orm
language: en
title: What is an ORM?
label: ORM
difficulty: easy
tags: [database, orm, sql]
verified: 2026-12-02
---

An ORM (Object-Relational Mapper) is a library that lets you read and write a relational database through the objects and methods of your programming language. It translates them to SQL and translates the results back into objects, so you rarely write SQL by hand for everyday queries.

## The problem it solves

A relational database stores data in tables made of rows and columns, and connects tables with foreign keys. Application code, especially in object-oriented languages, works with objects that contain other objects, hold references to each other and can inherit from each other. The two models do not fit together naturally. A `Question` object with a list of `Tag` objects is one value in memory, but in the database it is three tables (`Question`, `Tag` and a join table) linked by keys. This gap is often called the object-relational impedance mismatch.

An ORM sits between your code and the database, as an abstraction layer, and does that translation for you.

## What an ORM usually does

- Maps each model (a class or a schema definition) to a table, and each field to a column.
- Builds and runs the SQL for create, read, update and delete operations.
- Loads related records when you ask for them (relations).
- Converts values between database types and language types.
- Often handles schema changes through migrations.

## The same query, with and without an ORM

Finding the questions that have the `javascript` tag, in SQL:

```sql
SELECT q.id, q.title
FROM "Question" q
JOIN "QuestionTag" qt ON qt."questionId" = q.id
JOIN "Tag" t ON t.id = qt."tagId"
WHERE t.slug = 'javascript';
```

And with Prisma, the ORM used in this project:

```ts
const questions = await prisma.question.findMany({
  where: { questionTags: { some: { tag: { slug: "javascript" } } } },
  select: { id: true, title: true },
});
```

You describe what you want with plain objects, the ORM generates the SQL, and the result comes back as an array of typed objects.

## Two common patterns

Many ORMs follow one of two design patterns, and the choice shapes how your code is organised:

- **Active Record:** one object represents one row of a table. The same object holds the data, knows how to save and load itself, and contains the business rules for that data. It is simple and quick to learn.
- **Data Mapper:** a separate layer moves data between your objects and the database. Your domain objects contain no SQL and do not need to know the table structure, so the object model and the schema can change independently.

## Benefits

- You work with the same kind of structures you already use in the rest of your code.
- Less boilerplate, and less hand-written SQL (though not none).
- Faster to start a project, and migrations help with schema changes.
- Helpful when the application keeps a lot of state in objects with complex hierarchies (inheritance, for example).

## Trade-offs

- **The abstraction can hide what happens.** It is harder to debug a slow query when you did not write the SQL, and implementation details can leak through the abstraction.
- **The object model may not match the database perfectly.**
- **The N+1 problem.** If you load a list and then, in a loop, run one more query for each item's related records, ten items cost eleven queries. Most ORMs let you ask for the related data in the same query (in Prisma, with `include`).

```ts
// N+1 (illustrative models): one query for the list, then one more per user
const users = await prisma.user.findMany();
for (const user of users) {
  user.posts = await prisma.post.findMany({ where: { authorId: user.id } });
}

// One round trip: ask for the relation up front
const usersWithPosts = await prisma.user.findMany({
  include: { posts: true },
});
```

- **An ORM is not a replacement for knowing SQL.** For reports or very complex queries, many teams drop down to raw SQL next to the ORM. It is also not the right tool for every project, so weigh what it gives you against what you need.

## References

- [What is an ORM? (Prisma Data Guide)](https://www.prisma.io/dataguide/types/relational/what-is-an-orm)
- [Data Mapper (Martin Fowler, Patterns of Enterprise Application Architecture)](https://martinfowler.com/eaaCatalog/dataMapper.html)
- [Active Record (Martin Fowler, Patterns of Enterprise Application Architecture)](https://martinfowler.com/eaaCatalog/activeRecord.html)
- [Relation queries and the n+1 problem (Prisma documentation)](https://www.prisma.io/docs/orm/prisma-client/queries/relation-queries)
