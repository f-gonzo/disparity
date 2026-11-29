function smoothProgress(time: number, start: number, end: number) {
  const progress = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return progress * progress * (3 - 2 * progress);
}

export function shareMotion(time: number): { anchor: number; sweep: number; result: number; proof: number } {
  const seconds = Number.isNaN(time) ? 0 : time;

  return {
    anchor: smoothProgress(seconds, 0.25, 0.9),
    sweep: smoothProgress(seconds, 0.65, 2.2),
    result: smoothProgress(seconds, 1.7, 2.45),
    proof: smoothProgress(seconds, 2.25, 3.15),
  };
}
