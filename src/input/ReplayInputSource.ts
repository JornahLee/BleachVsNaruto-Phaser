import type { FrameInput } from "../game/types";
import {
  DEFAULT_CONFIG_VERSION,
  REPLAY_FORMAT_VERSION,
  type ReplayRecording,
} from "../replay/ReplayRecorder";

export class ReplayInputSource {
  private nextIndex = 0;

  constructor(
    private readonly recording: ReplayRecording,
    expectedConfigVersion = DEFAULT_CONFIG_VERSION,
  ) {
    if (recording.formatVersion !== REPLAY_FORMAT_VERSION) {
      throw new Error(`Unsupported replay format version ${recording.formatVersion}`);
    }
    if (recording.configVersion !== expectedConfigVersion) {
      throw new Error(
        `Replay config ${recording.configVersion} does not match ${expectedConfigVersion}`,
      );
    }
  }

  get hasNext(): boolean {
    return this.nextIndex < this.recording.frames.length;
  }

  read(): FrameInput {
    const input = this.recording.frames[this.nextIndex];
    if (!input) throw new Error("Replay is exhausted");
    if (input.frame !== this.nextIndex) {
      throw new Error(`Expected replay frame ${this.nextIndex}, received ${input.frame}`);
    }
    this.nextIndex += 1;
    return {
      frame: input.frame,
      player1: { ...input.player1 },
      player2: { ...input.player2 },
    };
  }

  reset(): void {
    this.nextIndex = 0;
  }
}
