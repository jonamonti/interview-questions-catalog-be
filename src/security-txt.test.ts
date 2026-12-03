import request from "supertest";
import app from "./app";
import { SECURITY_TXT, SECURITY_TXT_EXPIRES } from "./security-txt";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("security.txt", () => {
  it("is served as plain text at /.well-known/security.txt", async () => {
    // ACT
    const response = await request(app).get("/.well-known/security.txt");

    // ASSERT
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^text\/plain/);
    expect(response.text).toBe(SECURITY_TXT);
  });

  it("has the fields RFC 9116 requires: Contact and Expires", () => {
    // ACT & ASSERT
    expect(SECURITY_TXT).toMatch(/^Contact: https:\/\/.+$/m);
    expect(SECURITY_TXT).toMatch(/^Expires: \d{4}-\d{2}-\d{2}T/m);
  });

  it("still has more than 30 days before it expires: renew it in src/security-txt.ts", () => {
    // ACT
    const daysLeft =
      (new Date(SECURITY_TXT_EXPIRES).getTime() - Date.now()) / DAY_MS;

    // ASSERT
    expect(daysLeft).toBeGreaterThan(30);
  });
});
