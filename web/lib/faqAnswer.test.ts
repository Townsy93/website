import assert from "node:assert/strict";
import test from "node:test";

import { parseAnswer, plainAnswer } from "./faqAnswer.ts";

test("plain answers come back as one part", () => {
  assert.deepEqual(parseAnswer("No links here."), [{ text: "No links here." }]);
  assert.equal(plainAnswer("No links here."), "No links here.");
});

test("an inline site link is split out", () => {
  assert.deepEqual(parseAnswer("See our [cost guide](/insights/cost) for more."), [
    { text: "See our " },
    { text: "cost guide", href: "/insights/cost" },
    { text: " for more." },
  ]);
});

test("https links work and several links in one answer are kept in order", () => {
  const parts = parseAnswer("[a](/x) and [b](https://example.com/y)");
  assert.deepEqual(parts, [
    { text: "a", href: "/x" },
    { text: " and " },
    { text: "b", href: "https://example.com/y" },
  ]);
});

test("the structured-data text keeps the label and drops the markup", () => {
  assert.equal(
    plainAnswer("Price from $10,500 + GST. See [the guide](/insights/cost)."),
    "Price from $10,500 + GST. See the guide.",
  );
});

test("unsafe or protocol-relative targets are not turned into links", () => {
  for (const bad of [
    "[x](javascript:alert(1))",
    "[x](//evil.example)",
    "[x](http://insecure.example)",
    "[x](data:text/html,hi)",
  ]) {
    assert.deepEqual(parseAnswer(bad), [{ text: bad }]);
  }
});
