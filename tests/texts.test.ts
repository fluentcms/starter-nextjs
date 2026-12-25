import assert from "node:assert/strict";
import { test } from "node:test";
import { localeName, locales } from "../lib/locales";
import { textsOf } from "../lib/texts";

test("each locale has a name in its own language and every text", () => {
  assert.deepEqual(locales.map(localeName), ["English", "Français"]);
  for (const locale of locales) {
    for (const [name, text] of Object.entries(textsOf(locale))) {
      assert.ok(text.trim(), `${locale} ${name}`);
    }
  }
});
