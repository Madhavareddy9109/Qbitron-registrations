import { describe, expect, it } from "vitest";
import { createTicketCode, csvEscape } from "./registration";

describe("registration utilities", () => {
  it("creates readable ticket codes", () => {
    expect(createTicketCode("circuit-debugging", 23)).toBe("QB26-CIRCU-0023");
  });

  it("escapes CSV values safely", () => {
    expect(csvEscape('Reddy, "Madhava"')).toBe('"Reddy, ""Madhava"""');
  });
});
