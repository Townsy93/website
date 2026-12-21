// Sanity image asset ids end in `-<width>x<height>-<extension>`, so the
// picture's own proportions are known without another request.
const REF_SIZE = /-(\d+)x(\d+)-[a-z0-9]+$/i;

/**
 * The box a body image should be laid out in: its own proportions, no wider
 * than `maxWidth` and no taller than `maxHeight`. Giving the page the exact
 * size up front also reserves the space, so nothing jumps when it loads.
 *
 * Body images used to be cropped to a fixed 720 by 400 landscape box. That is
 * right for a photograph and wrong for the screenshots these posts mostly
 * carry: a phone screen (portrait) came out as a thin horizontal slice of
 * itself. Asking for the real proportions lets the whole picture show.
 * Falls back to the old 720 by 400 when the id has no size in it.
 */
export function figureBox(
  assetRef: string | null | undefined,
  maxWidth = 720,
  maxHeight = 512,
): { width: number; height: number } {
  const match = REF_SIZE.exec(assetRef ?? "");
  if (!match) return { width: maxWidth, height: Math.round((maxWidth * 400) / 720) };

  const naturalWidth = Number(match[1]);
  const naturalHeight = Number(match[2]);
  if (!naturalWidth || !naturalHeight) return { width: maxWidth, height: Math.round((maxWidth * 400) / 720) };

  const scale = Math.min(1, maxWidth / naturalWidth, maxHeight / naturalHeight);
  return { width: Math.round(naturalWidth * scale), height: Math.round(naturalHeight * scale) };
}
