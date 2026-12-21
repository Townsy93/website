import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { figureBox } from "./figureSize.ts";

describe("figureBox", () => {
  it("keeps a portrait phone screenshot portrait instead of cropping it to landscape", () => {
    const box = figureBox("image-0123abcd-458x870-webp");
    assert.deepEqual(box, { width: 458, height: 870 });
    assert.ok(box.height > box.width);
  });

  it("scales a wide image down to the maximum width, keeping its proportions", () => {
    assert.deepEqual(figureBox("image-0123abcd-1592x1274-webp"), { width: 720, height: 576 });
  });

  it("does not blow a small image up", () => {
    assert.deepEqual(figureBox("image-0123abcd-400x300-png"), { width: 400, height: 300 });
  });

  it("falls back to the old landscape box when the id carries no size", () => {
    assert.deepEqual(figureBox(undefined), { width: 720, height: 400 });
    assert.deepEqual(figureBox("not-an-asset-id"), { width: 720, height: 400 });
  });

  it("falls back rather than dividing by zero", () => {
    assert.deepEqual(figureBox("image-0123abcd-0x0-png"), { width: 720, height: 400 });
  });
});
