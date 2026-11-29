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

export function shareTypography(time: number) {
  return {
    logo: smoothProgress(time, 0, .66),
    dot: smoothProgress(time, .27, .78),
    map: smoothProgress(time, 0, 2.05),
    title: smoothProgress(time, .13, .81),
    subject: smoothProgress(time, .38, 1.07),
    counts: smoothProgress(time, 1.65, 2.55),
    action: smoothProgress(time, 2.34, 3.05),
  };
}
