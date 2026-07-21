export type IchigoActionId =
  | "idle"
  | "walk"
  | "jump"
  | "airAttack"
  | "shunpo"
  | "attack1"
  | "attack2"
  | "attack3"
  | "defend"
  | "guardHit"
  | "hit"
  | "ko";

export type IchigoAction = {
  sourceLabel: string;
  sourceFrames: readonly [start: number, end: number];
  frameUrls: readonly string[];
  loop: boolean;
};

const frameUrl = (frame: number): string =>
  `/assets/ichigo/frames/DefineSprite_274/${frame}.png`;

const frameRange = (start: number, end: number): readonly string[] =>
  Array.from({ length: end - start + 1 }, (_, index) => frameUrl(start + index));

export const ICHIGO_ASSET_ORIGIN = {
  x: 197.4,
  y: 336.55,
} as const;

export const ICHIGO_ACTIONS: Readonly<Record<IchigoActionId, IchigoAction>> = {
  idle: {
    sourceLabel: "站立",
    sourceFrames: [1, 9],
    frameUrls: frameRange(1, 9),
    loop: true,
  },
  walk: {
    sourceLabel: "走",
    sourceFrames: [10, 19],
    frameUrls: frameRange(10, 19),
    loop: true,
  },
  jump: {
    sourceLabel: "跳",
    sourceFrames: [40, 55],
    frameUrls: frameRange(40, 55),
    loop: false,
  },
  airAttack: {
    sourceLabel: "跳砍",
    sourceFrames: [127, 137],
    frameUrls: frameRange(127, 137),
    loop: false,
  },
  shunpo: {
    sourceLabel: "瞬步",
    sourceFrames: [20, 34],
    frameUrls: frameRange(20, 34),
    loop: false,
  },
  attack1: {
    sourceLabel: "砍1",
    sourceFrames: [146, 157],
    frameUrls: frameRange(146, 157),
    loop: false,
  },
  attack2: {
    sourceLabel: "砍2",
    sourceFrames: [163, 180],
    frameUrls: frameRange(163, 180),
    loop: false,
  },
  attack3: {
    sourceLabel: "砍3",
    sourceFrames: [182, 202],
    frameUrls: frameRange(182, 202),
    loop: false,
  },
  defend: {
    sourceLabel: "防御 / 防御2",
    sourceFrames: [593, 594],
    frameUrls: frameRange(593, 594),
    loop: false,
  },
  guardHit: {
    sourceLabel: "防住",
    sourceFrames: [605, 613],
    frameUrls: frameRange(605, 613),
    loop: false,
  },
  hit: {
    sourceLabel: "被打",
    sourceFrames: [617, 629],
    frameUrls: frameRange(617, 629),
    loop: false,
  },
  ko: {
    sourceLabel: "失败",
    sourceFrames: [811, 840],
    frameUrls: frameRange(811, 840),
    loop: false,
  },
};

export const ICHIGO_FRAME_TEXTURE_KEY = (url: string): string =>
  `ichigo:${url}`;

export const ICHIGO_ATTACK_EVIDENCE = {
  totalFrames: 12,
  activeFrames: [4, 6] as const,
  damage: 40,
  hitstunFrames: 9,
  knockbackX: 3,
  knockbackY: 0,
  hitReaction: "被打",
  provenance: "confirmed",
} as const;
