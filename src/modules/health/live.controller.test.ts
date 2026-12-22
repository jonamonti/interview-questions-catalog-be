import { prisma } from "../../db";
import { createMockResponse } from "../../test/mocks";
import liveController from "./live.controller";

jest.mock("../../db", () => ({ prisma: { $queryRaw: jest.fn() } }));

beforeEach(() => jest.clearAllMocks());

describe("liveController", () => {
  it("responds 200 without asking the database anything", () => {
    // ARRANGE
    const res = createMockResponse();

    // ACT
    liveController({} as never, res as never, jest.fn());

    // ASSERT
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: "Service is running",
      data: { status: "ok" },
    });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it("still responds 200 when the database is down", () => {
    // ARRANGE: the database being unreachable must not make the process look dead
    jest.mocked(prisma.$queryRaw).mockRejectedValue(new Error("down"));
    const res = createMockResponse();

    // ACT
    liveController({} as never, res as never, jest.fn());

    // ASSERT
    expect(res.status).toHaveBeenCalledWith(200);
  });
});
