import { exportToCanvas } from "@excalidraw/utils";

import { readCssTheme } from "../cssTheme";
import { exportToSvg } from "../scene/export";

import { Excalidraw } from "../index";

import { API } from "./helpers/api";
import { render, waitFor } from "./test-utils";

import type { CanvasTheme } from "../cssTheme";

const HOLLY = "#d21f33";
const SNOW = "#fffdf8";
const INK = "#123f2c";

const theme: CanvasTheme = {
  linearStripe: { colors: [HOLLY, SNOW], period: 16, ink: INK },
};

/** the stroke colors and line dashes an export painted */
const painted = async (
  strokeColor: string,
  exportScale = 1,
  strokeStyle: "solid" | "dashed" = "solid",
) => {
  const arrow = API.createElement({
    type: "arrow",
    strokeColor,
    strokeStyle,
    roughness: 0,
    width: 200,
    height: 0,
    points: [
      [0, 0],
      [200, 0],
    ] as any,
  });
  const canvas = await exportToCanvas({
    elements: [arrow],
    files: {},
    canvasTheme: theme,
    getDimensions: (width: number, height: number) => ({
      width: width * exportScale,
      height: height * exportScale,
      scale: exportScale,
    }),
  });
  const events: { type: string; props: Record<string, unknown> }[] = (
    canvas.getContext("2d") as any
  ).__getEvents();
  return {
    strokes: events
      .filter(({ type }) => type === "strokeStyle")
      .map(({ props }) => props.value),
    dashes: events
      .filter(({ type }) => type === "setLineDash")
      .map(({ props }) => props.segments),
  };
};

describe("a theme's stripe on lines", () => {
  it("reads two colors, a period and the theme's ink", () => {
    expect(
      readCssTheme({
        getPropertyValue: (name: string) =>
          ({
            "--canvas-linear-stripe": `${HOLLY} ${SNOW} 16`,
            "--element-stroke-color": INK,
          }[name] ?? ""),
      }).canvas.linearStripe,
    ).toEqual({ colors: [HOLLY, SNOW], period: 16, ink: INK });
  });

  it("draws an arrow in the theme's ink as bands of both colors", async () => {
    const { strokes, dashes } = await painted(INK);
    expect(strokes).toEqual(expect.arrayContaining([SNOW, HOLLY]));
    expect(dashes).toContainEqual([8, 8]);
    expect(strokes).not.toContain(INK);
  });

  it("draws it in the first color alone when a band is too small to see", async () => {
    const { strokes, dashes } = await painted(INK, 0.25);
    expect(strokes).toContain(HOLLY);
    expect(strokes).not.toContain(SNOW);
    expect(dashes).not.toContainEqual([8, 8]);
  });

  it("leaves a dashed arrow dashed, in the theme's ink", async () => {
    const { strokes } = await painted(INK, 1, "dashed");
    expect(strokes).toContain(INK);
    expect(strokes).not.toContain(HOLLY);
  });

  it("leaves an arrow a person colored in its own color", async () => {
    const { strokes } = await painted("#28648a");
    expect(strokes).toContain("#28648a");
    expect(strokes).not.toContain(HOLLY);
  });

  it("draws the bands in an SVG export too", async () => {
    const arrow = API.createElement({
      type: "arrow",
      strokeColor: INK,
      roughness: 0,
      width: 200,
      height: 0,
      points: [
        [0, 0],
        [200, 0],
      ] as any,
    });
    const svg = await exportToSvg(
      [arrow],
      { exportBackground: false, viewBackgroundColor: "#ffffff" },
      {},
      { canvasTheme: theme },
    );
    const strokes = [...svg.querySelectorAll("path")].map((path) =>
      path.getAttribute("stroke"),
    );
    expect(strokes).toEqual(expect.arrayContaining([HOLLY, SNOW]));
    expect(svg.querySelector("[stroke-dasharray]")).not.toBeNull();
  });

  it("keeps a closed line's own fill", async () => {
    const loop = API.createElement({
      type: "line",
      strokeColor: INK,
      backgroundColor: "#d5ecdc",
      roughness: 0,
      width: 100,
      height: 100,
      points: [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 0],
      ] as any,
    });
    const canvas = await exportToCanvas({
      elements: [loop],
      files: {},
      canvasTheme: theme,
    });
    const events: { type: string; props: Record<string, unknown> }[] = (
      canvas.getContext("2d") as any
    ).__getEvents();
    const fills = events
      .filter(({ type }) => type === "fillStyle")
      .map(({ props }) => props.value);
    expect(fills).toContain("#d5ecdc");
    expect(fills).not.toContain(HOLLY);
  });

  it("keeps an outline arrowhead hollow", async () => {
    const arrow = API.createElement({
      type: "arrow",
      strokeColor: INK,
      endArrowhead: "triangle_outline",
      roughness: 0,
      width: 200,
      height: 0,
      points: [
        [0, 0],
        [200, 0],
      ] as any,
    });
    const canvas = await exportToCanvas({
      elements: [arrow],
      files: {},
      canvasTheme: theme,
    });
    const events: { type: string; props: Record<string, unknown> }[] = (
      canvas.getContext("2d") as any
    ).__getEvents();
    expect(
      events
        .filter(({ type }) => type === "fillStyle")
        .map(({ props }) => props.value),
    ).not.toContain(HOLLY);
  });

  it("redraws an arrow already on screen when the theme starts striping", async () => {
    const plain = `:scope { --element-stroke-color: ${INK}; }`;
    const striped = `:scope { --element-stroke-color: ${INK}; --canvas-linear-stripe: ${HOLLY} ${SNOW} 16; }`;
    const arrow = API.createElement({
      type: "arrow",
      strokeColor: INK,
      roughness: 0,
      width: 200,
      height: 0,
      points: [
        [0, 0],
        [200, 0],
      ] as any,
    });
    const dashes: number[][] = [];
    const setLineDash = CanvasRenderingContext2D.prototype.setLineDash;
    vi.spyOn(
      CanvasRenderingContext2D.prototype,
      "setLineDash",
    ).mockImplementation(function (
      this: CanvasRenderingContext2D,
      segments: Iterable<number>,
    ) {
      dashes.push([...segments]);
      setLineDash.call(this, segments);
    });
    const { rerender } = await render(
      <Excalidraw css={plain} initialData={{ elements: [arrow] }} />,
    );
    await waitFor(() => expect(window.h.elements).toHaveLength(1));
    API.setAppState({ width: 1024, height: 768 });
    await waitFor(() => expect(window.h.state.width).toBe(1024));
    expect(dashes).not.toContainEqual([8, 8]);

    rerender(<Excalidraw css={striped} initialData={{ elements: [arrow] }} />);

    await waitFor(() => expect(dashes).toContainEqual([8, 8]));
    vi.restoreAllMocks();
  });
});
