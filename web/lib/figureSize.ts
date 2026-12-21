// Sanity image asset ids end in `-<width>x<height>-<extension>`, so the
// picture's own proportions are known without another request.
const REF_SIZE = /-(\d+)x(\d+)-[a-z0-9]+$/i;

/**
 * The box a body image should be laid out in: its own proportions, no wider
 * than `maxWidth`.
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
): { width: number; height: number } {
  const match = REF_SIZE.exec(assetRef ?? "");
  if (!match) return { width: maxWidth, height: Math.round((maxWidth * 400) / 720) };

  const naturalWidth = Number(match[1]);
  const naturalHeight = Number(match[2]);
  if (!naturalWidth || !naturalHeight) return { width: maxWidth, height: Math.round((maxWidth * 400) / 720) };

  const width = Math.min(naturalWidth, maxWidth);
  return { width, height: Math.round((width * naturalHeight) / naturalWidth) };
}
