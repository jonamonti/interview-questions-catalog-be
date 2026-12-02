---
slug: which-sql-joins-do-you-know
language: en
title: Which SQL joins do you know?
label: Joins
difficulty: medium
tags: [database, sql, join]
verified: 2026-12-02
---

A join combines rows from two tables into one result, usually by matching a foreign key to a primary key. The ones to know are `INNER JOIN`, the outer joins (`LEFT`, `RIGHT` and `FULL`) and `CROSS JOIN`, plus the self join, which is not a separate keyword but a way of using one.

## The example data

Two small tables: authors, and books that point to an author. Note that Linus has no books, and one book ("Anonymous") has no author.

```sql
-- authors: (1, Ada), (2, Grace), (3, Linus)
-- books:   (10, Notes, author 1), (11, Compilers, 2),
--          (12, Algorithms, 1),   (13, Anonymous, NULL)
```

## INNER JOIN

Keeps only the pairs of rows that satisfy the condition. Rows without a match on either side are dropped. It is the default, so `JOIN` alone means `INNER JOIN`.

```sql
SELECT a.name, b.title
FROM authors a
INNER JOIN books b ON b.author_id = a.id;
```

| name  | title      |
| ----- | ---------- |
| Ada   | Notes      |
| Grace | Compilers  |
| Ada   | Algorithms |

## LEFT (OUTER) JOIN

Keeps **every row of the left table**. When a left row has no match, the columns of the right table are filled with `NULL`.

```sql
SELECT a.name, b.title
FROM authors a
LEFT JOIN books b ON b.author_id = a.id;
```

| name  | title      |
| ----- | ---------- |
| Ada   | Notes      |
| Ada   | Algorithms |
| Grace | Compilers  |
| Linus | NULL       |

A useful trick: add `WHERE b.id IS NULL` to find the left rows **without** a match (here, the authors with no books). This is called an anti-join.

## RIGHT (OUTER) JOIN

The mirror image: keeps every row of the right table, with `NULL` for the left columns when there is no match. Most people simply swap the tables and use a `LEFT JOIN`.

```sql
SELECT a.name, b.title
FROM authors a
RIGHT JOIN books b ON b.author_id = a.id;
```

| name  | title      |
| ----- | ---------- |
| Ada   | Notes      |
| Grace | Compilers  |
| Ada   | Algorithms |
| NULL  | Anonymous  |

## FULL (OUTER) JOIN

Keeps the unmatched rows of **both** sides, with `NULL` on the side that has no match.

```sql
SELECT a.name, b.title
FROM authors a
FULL JOIN books b ON b.author_id = a.id;
```

| name  | title      |
| ----- | ---------- |
| Ada   | Notes      |
| Ada   | Algorithms |
| Grace | Compilers  |
| Linus | NULL       |
| NULL  | Anonymous  |

## CROSS JOIN

Pairs every row of one table with every row of the other (a Cartesian product), with no condition. With 3 authors and 4 books you get 12 rows. It is rarely what you want by accident, and it is useful for generating combinations.

```sql
SELECT * FROM authors CROSS JOIN books; -- 3 x 4 = 12 rows
```

## Self join

Joining a table to itself, with two aliases, to compare rows of the same table, for example to find pairs of books by the same author or an employee and their manager:

```sql
SELECT x.title AS first, y.title AS second
FROM books x
JOIN books y ON x.author_id = y.author_id AND x.id < y.id;
-- Notes, Algorithms
```

## How the condition is written

- `ON` takes any condition and is the most general form.
- `USING (column)` is shorthand for equality on a column that has the same name in both tables, and the column appears once in the result.
- `NATURAL JOIN` joins on every column name the two tables share. The PostgreSQL docs warn it is risky: adding a column with a matching name later silently changes the query.

## Things that trip people up

- A `WHERE` condition on the right table of a `LEFT JOIN` removes the rows with `NULL` and turns it back into an inner join. Put such filters in the `ON` clause when you want to keep the unmatched rows.
- A join that matches several rows multiplies the rows: Ada appears twice because she has two books.
- Index the foreign key column, so the join does not have to scan the whole table.

## References

- [Joined tables (PostgreSQL documentation)](https://www.postgresql.org/docs/current/queries-table-expressions.html)
- [Foreign keys (PostgreSQL documentation)](https://www.postgresql.org/docs/current/ddl-constraints.html)
