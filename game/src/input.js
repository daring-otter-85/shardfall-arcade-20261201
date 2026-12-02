// Keyboard + mouse input, translated into canvas coordinates.
// The game reads this once a frame; edge-triggered presses (start, restart,
// pause, mute) are consumed so one keypress never fires twice.

export function createInput(canvas) {
  const keys = new Set();
  const justPressed = new Set();

  const input = {
    mouseX: null, // canvas x under the pointer, or null until it moves
    mouseActive: false,
    clicked: false,
    wheel: 0,

    get left() {
      return keys.has('ArrowLeft') || keys.has('KeyA');
    },
    get right() {
      return keys.has('ArrowRight') || keys.has('KeyD');
    },
    /** True only on the frame the key went down. */
    pressed(code) {
      return justPressed.has(code);
    },
    /** True on the frame Enter/Space was pressed, or the canvas was clicked. */
    get actionPressed() {
      return (
        justPressed.has('Enter') ||
        justPressed.has('Space') ||
        justPressed.has('KeyR') ||
        this.clicked
      );
    },
    /** Clear the edge-triggered sets; called once per frame by the loop. */
    endFrame() {
      justPressed.clear();
      this.clicked = false;
    },
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    justPressed.add(event.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseActive = true;
    input.clicked = true;
    event.preventDefault();
  });
  // Right-clicking the canvas must not open the browser menu mid-game.
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}
