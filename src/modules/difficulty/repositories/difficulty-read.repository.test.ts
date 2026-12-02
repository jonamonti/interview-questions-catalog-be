import { prisma } from "../../../db";
import { countQuestionsByDifficulty } from "./difficulty-read.repository";

jest.mock("../../../db", () => ({
  prisma: { question: { groupBy: jest.fn() } },
}));

beforeEach(() => jest.clearAllMocks());

describe("countQuestionsByDifficulty", () => {
  it("groups the questions by difficulty", async () => {
    // ARRANGE
    const rows = [{ difficulty: "EASY", _count: { _all: 2 } }];
    jest.mocked(prisma.question.groupBy).mockResolvedValue(rows as never);

    // ACT
    const result = await countQuestionsByDifficulty();

    // ASSERT
    expect(result).toBe(rows);
    expect(prisma.question.groupBy).toHaveBeenCalledWith({
      by: ["difficulty"],
      _count: { _all: true },
    });
  });
});
