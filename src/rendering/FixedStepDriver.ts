export class FixedStepDriver {
  private accumulatorMs = 0;

  constructor(
    private readonly stepMs: number,
    private readonly step: () => void,
  ) {}

  update(deltaMs: number): void {
    this.accumulatorMs += Math.min(deltaMs, 250);
    while (this.accumulatorMs >= this.stepMs) {
      this.step();
      this.accumulatorMs -= this.stepMs;
    }
  }

  reset(): void {
    this.accumulatorMs = 0;
  }
}
