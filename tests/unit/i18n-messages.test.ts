import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import idMessages from "../../messages/id.json";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...collectLeafKeys(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function getValueAtPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, segment) => {
    if (acc && typeof acc === "object") {
      return (acc as Record<string, unknown>)[segment];
    }
    return undefined;
  }, obj);
}

describe("i18n message parity", () => {
  it("has identical translation keys in id.json and en.json", () => {
    const idKeys = collectLeafKeys(idMessages);
    const enKeys = collectLeafKeys(enMessages);
    expect(enKeys).toEqual(idKeys);
  });

  it("contains no empty translation strings in either locale", () => {
    for (const key of collectLeafKeys(idMessages)) {
      const idVal = getValueAtPath(idMessages, key);
      const enVal = getValueAtPath(enMessages, key);
      expect(typeof idVal).toBe("string");
      expect(typeof enVal).toBe("string");
      expect((idVal as string).trim().length).toBeGreaterThan(0);
      expect((enVal as string).trim().length).toBeGreaterThan(0);
    }
  });

  it("contains zero em dashes in id.json and en.json", () => {
    for (const key of collectLeafKeys(idMessages)) {
      const idVal = String(getValueAtPath(idMessages, key));
      const enVal = String(getValueAtPath(enMessages, key));
      expect(idVal).not.toContain("\u2014");
      expect(enVal).not.toContain("\u2014");
    }
  });
});
