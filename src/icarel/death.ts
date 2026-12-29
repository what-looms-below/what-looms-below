export interface DeathState {
  successes: number;
  failures: number;
  stable: boolean;
  dead: boolean;
}

export const deathState = (): DeathState => ({ successes: 0, failures: 0, stable: false, dead: false });

export function stabilize(state: DeathState) {
  if (state.dead) return;
  state.successes = state.failures = 0;
  state.stable = true;
}

function fail(state: DeathState, count: number) {
  state.stable = false;
  state.failures = Math.min(3, state.failures + count);
  if (state.failures === 3) state.dead = true;
}

export function damageAtZero(state: DeathState, previousHP: number, maxHP: number, damage: number, critical: boolean) {
  if (damage <= 0 || state.dead) return;
  if (damage - previousHP >= maxHP) {
    state.dead = true;
    state.stable = false;
  } else if (previousHP === 0) fail(state, critical ? 2 : 1);
}

export function deathSave(state: DeathState, die: number, bonus = 0) {
  if (die === 20) {
    Object.assign(state, deathState());
    return 'revived';
  }
  if (die === 1 || die + bonus < 10) fail(state, die === 1 ? 2 : 1);
  else if (++state.successes === 3) stabilize(state);
  if (state.dead) return 'dead';
  if (state.stable) return 'stable';
  return die !== 1 && die + bonus >= 10 ? 'success' : 'failure';
}
