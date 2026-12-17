import { isColorDark, isTransparent } from "./colors";

/**
 * Clips the outline to the four corners, keeping each rounded arc visible.
 */
export const clipToFrameCorners = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  length: number,
  margin: number,
  radius = 0,
) => {
  const reach = Math.max(length, Math.min(radius, width / 2, height / 2));
  const side = reach + margin;
  context.beginPath();
  context.rect(x - margin, y - margin, side, side);
  context.rect(x + width - reach, y - margin, side, side);
  context.rect(x - margin, y + height - reach, side, side);
  context.rect(x + width - reach, y + height - reach, side, side);
  context.clip();
};

/**
 * The ring under a frame's name that keeps it readable over a busy board:
 * the theme's, else the paper's colour, else, on clear paper such as a
 * painted backdrop, a veil that stands off the name.
 */
export const frameNameHalo = (
  nameColor: string,
  paper: string | undefined,
  themed: string | undefined,
) =>
  themed ??
  (paper && !isTransparent(paper)
    ? paper
    : isColorDark(nameColor)
    ? "rgba(255, 255, 255, 0.8)"
    : "rgba(0, 0, 0, 0.55)");
