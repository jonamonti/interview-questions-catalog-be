import request from "supertest";
import app from "../../app";
import { prisma } from "../../db";
import { seedQuestion } from "../../test/factories";
import { resetDatabase } from "../../test/reset-database";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe("GET /api/difficulties", () => {
  it("returns the three levels with 0 when there are no questions", async () => {
    // ACT
    const response = await request(app).get("/api/difficulties");

    // ASSERT
    expect(response.status).toBe(200);
    expect(response.body.data.list).toEqual([
      { difficulty: "easy", questionCount: 0 },
      { difficulty: "medium", questionCount: 0 },
      { difficulty: "hard", questionCount: 0 },
    ]);
  });

  it("counts the questions of each level", async () => {
    // ARRANGE
    await seedQuestion({ title: "A", difficulty: "easy" });
    await seedQuestion({ title: "B", difficulty: "easy" });
    await seedQuestion({ title: "C", difficulty: "hard" });

    // ACT
    const response = await request(app).get("/api/difficulties");

    // ASSERT
    expect(response.body.data.list).toEqual([
      { difficulty: "easy", questionCount: 2 },
      { difficulty: "medium", questionCount: 0 },
      { difficulty: "hard", questionCount: 1 },
    ]);
  });
});
