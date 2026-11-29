export function smoothProgress(time: number, start: number, end: number) {
  const progress = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return progress * progress * (3 - 2 * progress);
}

export function shareMotion(time: number) {
  const seconds = Number.isNaN(time) ? 0 : time;

  return {
    anchor: smoothProgress(seconds, .4, 1.5),
    sweep: smoothProgress(seconds, 2.3, 8.5),
    result: smoothProgress(seconds, 5.1, 7.4),
    proof: smoothProgress(seconds, 8, 9.6),
  };
}

export function shareTypography(time: number) {
  return {
    logo: smoothProgress(time, 0, .8),
    dot: smoothProgress(time, .38, .96),
    title: smoothProgress(time, .30, 1.30),
    subject: smoothProgress(time, .8, 2.0),
    counts: smoothProgress(time, 7.2, 8.6),
    action: smoothProgress(time, 9.1, 10.3),
  };
}
