const schedule = [1, 4, 10]; // seconds

export function backoffSeconds(attempt) {
  // attempt is 1-based
  if (attempt <= 0) attempt = 1;
  if (attempt > schedule.length) {
    return schedule[schedule.length - 1];
  }
  return schedule[attempt - 1];
}
