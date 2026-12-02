import { createMockResponse } from "../../../test/mocks";
import listDifficultiesService from "../services/list-difficulties.service";
import listDifficultiesController from "./list-difficulties.controller";

jest.mock("../services/list-difficulties.service", () => ({
  __esModule: true,
  default: jest.fn(),
}));

beforeEach(() => jest.clearAllMocks());

describe("listDifficultiesController", () => {
  it("responds 200 with the difficulty list", async () => {
    // ARRANGE
    const data = { list: [{ difficulty: "easy" as const, questionCount: 2 }] };
    jest.mocked(listDifficultiesService).mockResolvedValue(data);
    const res = createMockResponse();

    // ACT
    await listDifficultiesController({} as never, res as never, jest.fn());

    // ASSERT
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: "Difficulties retrieved successfully",
      data,
    });
  });
});
