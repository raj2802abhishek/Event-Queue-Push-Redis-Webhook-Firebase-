export function isTimestampFresh(tsSeconds, windowSeconds = 300) {
  if (!tsSeconds || !Number.isFinite(tsSeconds)) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return Math.abs(nowSeconds - tsSeconds) <= windowSeconds;
}
