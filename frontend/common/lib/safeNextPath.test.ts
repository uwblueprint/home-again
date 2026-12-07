import { getSafeNextPath } from "./safeNextPath";

describe("getSafeNextPath", () => {
  it("keeps relative paths", () => {
    expect(getSafeNextPath("/set-password")).toBe("/set-password");
    expect(getSafeNextPath("/reset-password")).toBe("/reset-password");
  });

  it("falls back when next is missing", () => {
    expect(getSafeNextPath(null)).toBe("/set-password");
    expect(getSafeNextPath(undefined)).toBe("/set-password");
    expect(getSafeNextPath("")).toBe("/set-password");
  });

  it("ignores absolute and protocol-relative URLs", () => {
    expect(getSafeNextPath("https://evil.com")).toBe("/set-password");
    expect(getSafeNextPath("http://evil.com/phish")).toBe("/set-password");
    expect(getSafeNextPath("//evil.com")).toBe("/set-password");
    expect(getSafeNextPath("/\\evil.com")).toBe("/set-password");
  });
});
