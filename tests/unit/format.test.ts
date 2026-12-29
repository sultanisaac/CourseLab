import { describe, expect, it } from "vitest";
import { formatDayOfWeek, formatIDR, formatJakartaDate, formatJakartaDateTime } from "@/lib/format";

describe("formatIDR", () => {
  it("formats Indonesian Rupiah with dots and Rp prefix for id locale", () => {
    expect(formatIDR(1_250_000, "id")).toBe("Rp 1.250.000");
    expect(formatIDR(850_000, "id")).toBe("Rp 850.000");
    expect(formatIDR(0, "id")).toBe("Rp 0");
  });

  it("formats Indonesian Rupiah with commas and IDR prefix for en locale", () => {
    expect(formatIDR(1_250_000, "en")).toBe("IDR 1,250,000");
    expect(formatIDR(850_000, "en")).toBe("IDR 850,000");
  });
});

describe("Asia/Jakarta date formatting", () => {
  it("converts UTC timestamps to WIB (+07:00)", () => {
    // 2027-01-10T18:30:00Z = 2027-01-11 01:30 WIB
    const utcDate = new Date("2027-01-10T18:30:00.000Z");
    expect(formatJakartaDateTime(utcDate, "en")).toBe("11 Jan 2027, 01:30 WIB");
    expect(formatJakartaDate(utcDate, "id")).toBe("11 Jan 2027");
  });

  it("formats day of week per locale", () => {
    expect(formatDayOfWeek(1, "id")).toBe("Senin");
    expect(formatDayOfWeek(1, "en")).toBe("Monday");
    expect(formatDayOfWeek(6, "id")).toBe("Sabtu");
    expect(formatDayOfWeek(6, "en")).toBe("Saturday");
  });
});
