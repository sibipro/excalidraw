import { pointDistance, pointFrom, pointRotateRads } from "@excalidraw/math";

import {
  getElementAbsoluteCoords,
  hitElementBoundingBox,
} from "@excalidraw/element";

import type { GlobalPoint, Radians } from "@excalidraw/math";

import type { Bounds } from "@excalidraw/common";
import type {
  ElementsMap,
  NonDeletedExcalidrawElement,
} from "@excalidraw/element/types";

import type { AppState } from "../../types";

/** The box a link's tooltip hangs from, in CSS px, at the element's top-right corner. */
const LINK_ANCHOR = 24;

const centreOf = ([x1, y1, x2, y2]: Bounds) =>
  pointFrom<GlobalPoint>((x1 + x2) / 2, (y1 + y2) / 2);

/** Where a link's tooltip hangs, as `[x, y, width, height]` in scene units. */
export const getLinkHandleFromCoords = (
  bounds: Bounds,
  angle: Radians,
  appState: Pick<AppState, "zoom">,
): Bounds => {
  const size = LINK_ANCHOR / appState.zoom.value;
  const [x, y] = pointRotateRads(
    pointFrom<GlobalPoint>(bounds[2], bounds[1]),
    centreOf(bounds),
    angle,
  );
  return [x - size / 2, y - size / 2, size, size];
};

/**
 * How far a point is from a linked element's centre, in scene units, when a
 * press there opens the link: anywhere on the element in view mode or with
 * Cmd/Ctrl held, so a plain press still selects or drags it. Infinity when it
 * does not open.
 */
export const linkHitDistance = (
  element: NonDeletedExcalidrawElement,
  elementsMap: ElementsMap,
  appState: AppState,
  point: GlobalPoint,
  opening: boolean,
) => {
  if (
    !element.link ||
    appState.selectedElementIds[element.id] ||
    !(appState.viewModeEnabled || opening) ||
    !hitElementBoundingBox(point, element, elementsMap)
  ) {
    return Infinity;
  }
  const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
  return pointDistance(point, centreOf([x1, y1, x2, y2]));
};
