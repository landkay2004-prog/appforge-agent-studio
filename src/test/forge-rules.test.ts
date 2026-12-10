import { describe, expect, it } from "vitest";
import { isValidDatabasePayload, MAX_DATABASE_BASE64_LENGTH, slugifyProjectName } from "@/lib/project-utils";

describe("Règles des projets Forge IA", () => {
  it("transforme le nom du projet en lien lisible, accents compris", () => {
    expect(slugifyProjectName("Mon Application Élégante !")).toBe("mon-application-elegante");
  });

  it("accepte une base SQLite vide ou encodée en base64", () => {
    expect(isValidDatabasePayload("")).toBe(true);
    expect(isValidDatabasePayload("U1FMaXRl")).toBe(true);
    expect(isValidDatabasePayload("pas-de-base64!")).toBe(false);
  });

  it("refuse une base qui dépasse la limite de stockage par envoi", () => {
    expect(isValidDatabasePayload("A".repeat(MAX_DATABASE_BASE64_LENGTH + 4))).toBe(false);
  });
});
