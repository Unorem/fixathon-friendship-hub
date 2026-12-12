import { describe, expect, it } from "vitest";
import { chatKey, languageOf, responseLanguage, translate } from "@/lib/hydro/i18n";

describe("Swedish and English language choice", () => {
  it("defaults to Swedish and accepts English", () => {
    expect(languageOf(undefined)).toBe("sv");
    expect(languageOf("fr")).toBe("sv");
    expect(languageOf("en")).toBe("en");
  });
  it("keeps Swedish chats compatible and never reuses them for English", () => {
    expect(chatKey({ type: "plant", id: "H470" }, "sv")).toBe("plant:H470");
    expect(chatKey({ type: "plant", id: "H470" }, "en")).toBe("plant:H470:en");
    expect(chatKey({ type: "shortlist" }, "en")).toBe("shortlist:en");
  });
  it("translates visible controls and preserves dynamic values", () => {
    expect(translate("Skapa fältplan", "en")).toBe("Create fieldwork plan");
    expect(translate("Skapa fältplan", "sv")).toBe("Skapa fältplan");
    expect(
      translate(
        "Ingen: även om fåran koncentrerade flödet 5× kräver zonen ~57× flodmedlets specifika vattenföring",
        "en",
      ),
    ).toContain("~57×");
  });
  it("instructs English free text without changing schema enums or honesty rules", () => {
    expect(responseLanguage("en")).toContain("All free text MUST be in English");
    expect(responseLanguage("en")).toContain("preserve every honesty and source rule");
    expect(responseLanguage("en", true)).toContain("enum values unchanged");
    expect(responseLanguage("en")).toContain("Investigate with reservations");
  });
  it("translates descriptive plant labels without changing real plant identities or capacity", () => {
    expect(translate("Tyskt småverk, 70 kW", "en")).toBe("German small hydropower plant, 70 kW");
    expect(translate("Tyskt småverk, 6468 kW", "en")).toBe("German small hydropower plant, 6468 kW");
    expect(translate("Tyskt småverk, 70 kW", "sv")).toBe("Tyskt småverk, 70 kW");
    expect(translate("Blybergs kraftverk", "en")).toBe("Blybergs kraftverk");
    expect(translate("St. Pantaleon", "en")).toBe("St. Pantaleon");
  });
});
