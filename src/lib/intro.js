/**
 * Tiny signal for "the preloader has lifted", so the hero can start its pour at
 * the right moment whether or not a preloader ran on this visit.
 */
let done = false;
const waiters = new Set();

export function markIntroDone() {
  if (done) return;
  done = true;
  waiters.forEach((fn) => fn());
  waiters.clear();
}

export function onIntroDone(fn) {
  if (done) {
    fn();
    return () => {};
  }
  waiters.add(fn);
  return () => waiters.delete(fn);
}

export function isIntroDone() {
  return done;
}
