import {
  ICHIGO_ACTIONS,
  ICHIGO_ASSET_ORIGIN,
  type IchigoActionId,
} from "../data/ichigo";
import type { Facing, FighterState } from "../game/types";

const ACTION_BY_STATE: Readonly<Record<FighterState, IchigoActionId>> = {
  idle: "idle",
  walk: "walk",
  jump: "jump",
  attack: "attack",
  // Stage 6C replaces these fallbacks with the sourced guard frames.
  defend: "idle",
  guardHit: "hit",
  hitstun: "hit",
  ko: "ko",
};

export const ICHIGO_TEXTURE_ORIGIN = {
  x: ICHIGO_ASSET_ORIGIN.x / 863,
  y: ICHIGO_ASSET_ORIGIN.y / 552,
} as const;

export type IchigoPresentation = {
  actionId: IchigoActionId;
  frameUrl: string;
  flipX: boolean;
  originX: number;
  originY: number;
};

export const getIchigoPresentation = (
  state: FighterState,
  facing: Facing,
  stateFrame: number,
  actionFrame: number,
): IchigoPresentation => {
  const actionId = ACTION_BY_STATE[state];
  const action = ICHIGO_ACTIONS[actionId];
  const sourceFrame = state === "attack" || state === "hitstun"
    ? actionFrame
    : stateFrame;
  const frameIndex = action.loop
    ? sourceFrame % action.frameUrls.length
    : Math.min(sourceFrame, action.frameUrls.length - 1);
  const flipX = facing === -1;

  return {
    actionId,
    frameUrl: action.frameUrls[Math.max(0, frameIndex)],
    flipX,
    originX: flipX ? 1 - ICHIGO_TEXTURE_ORIGIN.x : ICHIGO_TEXTURE_ORIGIN.x,
    originY: ICHIGO_TEXTURE_ORIGIN.y,
  };
};
