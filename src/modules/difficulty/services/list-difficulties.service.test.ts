import { countQuestionsByDifficulty } from "../repositories/difficulty-read.repository";
import listDifficultiesService from "./list-difficulties.service";

jest.mock("../repositories/difficulty-read.repository", () => ({
  countQuestionsByDifficulty: jest.fn(),
}));

beforeEach(() => jest.clearAllMocks());

describe("listDifficultiesService", () => {
  it("returns the three levels in order, with 0 for a missing one", async () => {
    // ARRANGE
    jest.mocked(countQuestionsByDifficulty).mockResolvedValue([
      { difficulty: "HARD", _count: { _all: 1 } },
      { difficulty: "EASY", _count: { _all: 12 } },
    ] as never);

    // ACT
    const result = await listDifficultiesService();

    // ASSERT
    expect(result).toEqual({
      list: [
        { difficulty: "easy", questionCount: 12 },
        { difficulty: "medium", questionCount: 0 },
        { difficulty: "hard", questionCount: 1 },
      ],
    });
  });
});
