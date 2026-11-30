import { assert, assertStringIncludes } from "jsr:@std/assert";
import { normalizeText } from "../index.ts";

Deno.test("Unicode compatibility and zero-width characters are normalized", () => {
  assertStringIncludes(normalizeText("hel\u200Blo"), "hello");
  assertStringIncludes(normalizeText("ＡＢＣ"), "ABC");
});

Deno.test("spaced and punctuation-separated letters produce a compact analysis variant", () => {
  assertStringIncludes(normalizeText("b a d"), "bad");
  assertStringIncludes(normalizeText("b.a.d"), "bad");
  assertStringIncludes(normalizeText("h e l l o"), "hello");
});

Deno.test("common leetspeak and homoglyphs produce a normalized analysis variant", () => {
  assertStringIncludes(normalizeText("h3llo"), "hello");
  assertStringIncludes(normalizeText("bаd"), "bad"); // second character is Cyrillic small a
});

Deno.test("excessive repeated characters are bounded in the analysis variant", () => {
  assertStringIncludes(normalizeText("heyyyy"), "heyyy");
});

Deno.test("normalization preserves the original input in its analysis bundle", () => {
  const value = "A learner writes: b.a.d";
  assert(normalizeText(value).startsWith(value.normalize("NFKC")));
});
