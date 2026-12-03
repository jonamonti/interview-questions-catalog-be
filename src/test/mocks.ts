export type MockResponse = {
  status: jest.Mock;
  json: jest.Mock;
  send: jest.Mock;
  locals: Record<string, unknown>;
};

export const createMockResponse = (): MockResponse => {
  const res = {
    status: jest.fn(),
    json: jest.fn(),
    send: jest.fn(),
    locals: {},
  };
  res.status.mockReturnValue(res);
  return res;
};
