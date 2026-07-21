import { describe, expect, it } from "vitest";

import { ICHIGO_ACTIONS } from "../data/ichigo";
import {
  getIchigoPresentation,
  ICHIGO_TEXTURE_ORIGIN,
} from "./IchigoPresentation";

describe("Ichigo presentation", () => {
  it("loops idle and walk frames from the fixed simulation frame", () => {
    expect(getIchigoPresentation("idle", 1, 9, 0).frameUrl)
      .toBe(ICHIGO_ACTIONS.idle.frameUrls[0]);
    expect(getIchigoPresentation("walk", 1, 11, 0).frameUrl)
      .toBe(ICHIGO_ACTIONS.walk.frameUrls[1]);
  });

  it("uses the battle action frame for attacks and hit reactions", () => {
    expect(getIchigoPresentation("attack", 1, 99, 5).frameUrl)
      .toBe(ICHIGO_ACTIONS.attack1.frameUrls[5]);
    expect(getIchigoPresentation("hitstun", 1, 99, 3).frameUrl)
      .toBe(ICHIGO_ACTIONS.hit.frameUrls[3]);
    expect(getIchigoPresentation("guardHit", 1, 99, 4).frameUrl)
      .toBe(ICHIGO_ACTIONS.guardHit.frameUrls[4]);
  });

  it("selects each attack stage and its local action frame", () => {
    expect(getIchigoPresentation("attack", 1, 99, 4, 1).frameUrl)
      .toBe(ICHIGO_ACTIONS.attack1.frameUrls[4]);
    expect(getIchigoPresentation("attack", 1, 99, 5, 2).frameUrl)
      .toBe(ICHIGO_ACTIONS.attack2.frameUrls[5]);
    expect(getIchigoPresentation("attack", 1, 99, 7, 3).frameUrl)
      .toBe(ICHIGO_ACTIONS.attack3.frameUrls[7]);
  });

  it("uses the air attack action and battle action frame", () => {
    const presentation = getIchigoPresentation("airAttack", -1, 99, 6);

    expect(presentation.actionId).toBe("airAttack");
    expect(presentation.frameUrl).toBe(ICHIGO_ACTIONS.airAttack.frameUrls[6]);
    expect(presentation.flipX).toBe(true);
  });

  it("uses the shunpo action and battle action frame", () => {
    const presentation = getIchigoPresentation("shunpo", -1, 99, 8);

    expect(presentation.actionId).toBe("shunpo");
    expect(presentation.frameUrl).toBe(ICHIGO_ACTIONS.shunpo.frameUrls[8]);
    expect(presentation.flipX).toBe(true);
  });

  it("enters guard and holds its sourced final pose", () => {
    expect(getIchigoPresentation("defend", 1, 0, 0).frameUrl)
      .toBe(ICHIGO_ACTIONS.defend.frameUrls[0]);
    expect(getIchigoPresentation("defend", 1, 99, 0).frameUrl)
      .toBe(ICHIGO_ACTIONS.defend.frameUrls.at(-1));
  });

  it("holds non-looping jump and KO actions on their final frame", () => {
    expect(getIchigoPresentation("jump", 1, 100, 0).frameUrl)
      .toBe(ICHIGO_ACTIONS.jump.frameUrls.at(-1));
    expect(getIchigoPresentation("ko", 1, 100, 0).frameUrl)
      .toBe(ICHIGO_ACTIONS.ko.frameUrls.at(-1));
  });

  it("mirrors both the texture and its non-centered origin", () => {
    const right = getIchigoPresentation("idle", 1, 0, 0);
    const left = getIchigoPresentation("idle", -1, 0, 0);

    expect(right.flipX).toBe(false);
    expect(left.flipX).toBe(true);
    expect(right.originX).toBe(ICHIGO_TEXTURE_ORIGIN.x);
    expect(left.originX).toBe(1 - ICHIGO_TEXTURE_ORIGIN.x);
    expect(left.originY).toBe(right.originY);
  });
});
