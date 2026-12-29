import { describe, expect, it } from "vitest";
import { redisKeys } from "@/server/keys";

describe("redisKeys", () => {
  it("normalizes email and slug lookup keys to lowercase", () => {
    expect(redisKeys.userByEmail("  Parent@Example.COM ")).toBe("user:email:parent@example.com");
    expect(redisKeys.programBySlug(" Mandarin ")).toBe("program:slug:mandarin");
    expect(redisKeys.tutorBySlug(" Sensei-Kenji ")).toBe("tutor:slug:sensei-kenji");
  });

  it("builds structured composite keys matching the specification", () => {
    expect(redisKeys.classSeats("cls-1")).toBe("class:cls-1:seats");
    expect(redisKeys.slotHold("tutor-1", "2027-01-10T09:00Z")).toBe(
      "slot-hold:tutor-1:2027-01-10T09:00Z",
    );
    expect(redisKeys.webhookProcessed("evt-123")).toBe("webhook:processed:evt-123");
  });
});
