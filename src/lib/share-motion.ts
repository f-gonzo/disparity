export function smoothProgress(time: number, start: number, end: number) {
  const progress = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return progress * progress * (3 - 2 * progress);
}

export function shareMotion(time: number) {
  const seconds = Number.isNaN(time) ? 0 : time;

  return {
    logo: smoothProgress(seconds, 0, .8),
    dot: smoothProgress(seconds, .38, .96),
    title: smoothProgress(seconds, .30, 1.30),
    subject: smoothProgress(seconds, .8, 2),
    sweep: smoothProgress(seconds, 1.15, 7.7),
    topic: smoothProgress(seconds, .85, 7),
    collapse: smoothProgress(seconds, 4.5, 6.05),
    amount: smoothProgress(seconds, 5.95, 7.45),
    caption: smoothProgress(seconds, 6.75, 8.1),
    action: smoothProgress(seconds, 8.2, 9.3),
  };
}
