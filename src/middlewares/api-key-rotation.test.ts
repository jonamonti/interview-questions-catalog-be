import apiKey from "./api-key";
import { AppError } from "../utils/app-error";

// A second key is accepted while the API key is being rotated
jest.mock("../config", () => ({
  API_KEY: "new-key-for-the-rotation",
  API_KEY_PREVIOUS: "old-key-being-retired",
}));

const requestWithKey = (key?: string) =>
  ({ header: jest.fn().mockReturnValue(key) }) as never;

describe("apiKey during a rotation", () => {
  it.each(["new-key-for-the-rotation", "old-key-being-retired"])(
    "accepts %j",
    (key) => {
      // ARRANGE
      const next = jest.fn();

      // ACT
      apiKey(requestWithKey(key), { locals: {} } as never, next);

      // ASSERT
      expect(next).toHaveBeenCalledWith();
    },
  );

  it.each([undefined, "", "a-third-key", "old-key-being-retired-plus"])(
    "refuses %j",
    (key) => {
      // ACT & ASSERT
      expect(() =>
        apiKey(requestWithKey(key), { locals: {} } as never, jest.fn()),
      ).toThrow(AppError);
    },
  );
});
