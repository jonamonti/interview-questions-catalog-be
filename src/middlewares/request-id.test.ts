import requestId from "./request-id";

const run = (incoming?: string) => {
  const req = {
    header: jest.fn().mockReturnValue(incoming),
  } as never as { requestId?: string; header: jest.Mock };
  const res = { setHeader: jest.fn() };
  const next = jest.fn();
  requestId(req as never, res as never, next);
  return { req, res, next };
};

describe("requestId", () => {
  it("makes an id when the caller sent none, and returns it in x-request-id", () => {
    // ACT
    const { req, res, next } = run();

    // ASSERT
    expect(req.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.setHeader).toHaveBeenCalledWith("x-request-id", req.requestId);
    expect(next).toHaveBeenCalledWith();
  });

  it("keeps a plain id sent by the caller", () => {
    // ACT
    const { req, res } = run("trace-abc_123.XYZ");

    // ASSERT
    expect(req.requestId).toBe("trace-abc_123.XYZ");
    expect(res.setHeader).toHaveBeenCalledWith(
      "x-request-id",
      "trace-abc_123.XYZ",
    );
  });

  it.each([
    ["too short", "abc"],
    ["too long", "a".repeat(65)],
    ["with spaces", "has some spaces here"],
    ["with odd characters", "id<script>alert(1)</script>"],
    ["with a line break", "line-one\nline-two-x"],
  ])("replaces an id that is %s", (_name, incoming) => {
    // ACT
    const { req } = run(incoming);

    // ASSERT
    expect(req.requestId).not.toBe(incoming);
    expect(req.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });
});
