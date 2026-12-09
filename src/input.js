const ACTIONS = {
  Digit1: 'swarm', Numpad1: 'swarm',
  Digit2: 'shield', Digit3: 'repair', KeyE: 'pulse',
};

export function getKeyAction(code) {
  return ACTIONS[code] ?? null;
}

export function getMovementInput(keys) {
  return {
    forward: Number(keys.has('KeyW') || keys.has('ArrowUp'))
      - Number(keys.has('KeyS') || keys.has('KeyX') || keys.has('ArrowDown')),
    strafe: Number(keys.has('KeyD') || keys.has('ArrowRight'))
      - Number(keys.has('KeyA') || keys.has('ArrowLeft')),
  };
}
