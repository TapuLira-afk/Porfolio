import { describe, expect, it } from "vitest";
import { scoreBand } from "./lighthouse";

describe("scoreBand", () => {
  it("maps scores >= 0.9 to good", () => {
    expect(scoreBand(1)).toBe("good");
    expect(scoreBand(0.9)).toBe("good");
  });

  it("maps scores 0.5–0.89 to warn", () => {
    expect(scoreBand(0.89)).toBe("warn");
    expect(scoreBand(0.5)).toBe("warn");
  });

  it("maps scores < 0.5 to bad", () => {
    expect(scoreBand(0.49)).toBe("bad");
    expect(scoreBand(0)).toBe("bad");
  });
});
