---
slug: primary-key-and-foreign-key
language: en
title: What are a primary key and a foreign key?
label: Keys
difficulty: easy
tags: [database, sql, primary-key, foreign-key]
verified: 2026-12-02
---

A **primary key** (PK) is the column, or set of columns, that uniquely identifies each row of a table: its values must be unique and never null. A **foreign key** (FK) is a column whose values must match a value in another table (normally its primary key), which links the two tables.

This rule, that a foreign key can never point to a row that does not exist, is called referential integrity, and it is how the database keeps related tables consistent.

## Primary key

- It identifies one row, so no two rows can have the same value and the value can never be `NULL`.
- A table can have **only one** primary key (it can have several other `UNIQUE` constraints).
- The database creates an index on it automatically, so lookups by key are fast.
- It can span several columns (a composite key), which is common in join tables.

```sql
CREATE TABLE authors (
  id   integer PRIMARY KEY,
  name text NOT NULL
);

-- Composite primary key: the pair must be unique
CREATE TABLE order_items (
  order_id   integer,
  product_no integer,
  quantity   integer,
  PRIMARY KEY (order_id, product_no)
);
```

Trying to break the rule fails:

```sql
INSERT INTO authors VALUES (1, 'Ada');
INSERT INTO authors VALUES (1, 'Dup');
-- ERROR: duplicate key value violates unique constraint "authors_pkey"
INSERT INTO authors VALUES (NULL, 'Nobody');
-- ERROR: null value in column "id" violates not-null constraint
```

Primary keys are either **natural** (a real-world value that is already unique, such as a country code) or **surrogate** (a value created only to identify the row, such as an auto-incrementing integer or a UUID). Surrogate keys are the most common, because real-world values tend to change.

## Foreign key

A foreign key says "this value must exist in that other table". The database rejects any row that would point to a parent that does not exist:

```sql
CREATE TABLE books (
  id        integer PRIMARY KEY,
  title     text NOT NULL,
  author_id integer REFERENCES authors (id)
);

INSERT INTO books VALUES (10, 'Notes', 1);   -- ok: author 1 exists
INSERT INTO books VALUES (20, 'Ghost', 99);
-- ERROR: insert or update on table "books" violates foreign key constraint
```

Details worth knowing:

- If you leave out the column list (`REFERENCES authors`), it points to the other table's primary key.
- A foreign key column can contain `NULL` (a book without an author) unless you also declare it `NOT NULL`.
- The referenced columns are always indexed, but the referencing column is **not** indexed automatically. You should usually add an index yourself, because deleting or updating a parent row has to search the child table.

## What happens when the parent row is deleted

You choose the behavior with `ON DELETE` (and `ON UPDATE` accepts the same actions):

| Action                | Behavior                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------- |
| `NO ACTION` (default) | the delete is rejected if it would leave orphans, but the check can be deferred to the end of the transaction |
| `RESTRICT`            | the delete is refused immediately                                                                             |
| `CASCADE`             | the rows that reference it are deleted too                                                                    |
| `SET NULL`            | the foreign key column is set to `NULL`                                                                       |
| `SET DEFAULT`         | the column is set to its default value                                                                        |

```sql
CREATE TABLE books (
  id        integer PRIMARY KEY,
  title     text NOT NULL,
  author_id integer REFERENCES authors (id) ON DELETE CASCADE
);

DELETE FROM authors WHERE id = 1; -- also deletes that author's books
```

Use `CASCADE` for parts that cannot exist without their parent (the line items of an order), and `RESTRICT` or `NO ACTION` for independent objects. `SET NULL` and `SET DEFAULT` fit optional links.

## In this project

The catalog uses both. `Question` and `Tag` each have an integer primary key, and the join table `QuestionTag` has a composite primary key (`questionId`, `tagId`) with two foreign keys that use `ON DELETE CASCADE`, so deleting a question removes its links to tags but keeps the tags.

## References

- [Constraints: primary keys and foreign keys (PostgreSQL documentation)](https://www.postgresql.org/docs/current/ddl-constraints.html)
