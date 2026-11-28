/**
 * 统一键盘与鼠标输入控制器。
 * 支持键盘完整操作，同时支持鼠标点击界面按钮、左键跳/拍翅滑翔、右键羽毛冲刺与指针位置引导。
 */
import { GAME_SCREEN, VIEW } from './constants.js';

export class InputController {
  constructor(canvas, onUiAction) {
    this.canvas = canvas;
    this.onUiAction = onUiAction;
    this.keys = new Set();
    this.jumpPressed = false;
    this.downPressed = false;
    this.dashPressed = false;
    this.pepperPressed = false;
    this.mouseDownLeft = false;
    this.mouseX = VIEW.width * 0.5;
    this.mouseY = VIEW.height * 0.5;
    this.mouseActive = false;
    this.buttons = [];
    this.hoveredButtonId = null;

    this.bindEvents();
  }

  setButtons(buttons) {
    this.buttons = buttons;
    this.updateHover();
  }

  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * VIEW.width;
    const y = ((clientY - rect.top) / rect.height) * VIEW.height;
    return { x, y };
  }

  updateHover() {
    let found = null;
    for (let i = 0; i < this.buttons.length; i += 1) {
      const b = this.buttons[i];
      if (this.mouseX >= b.x && this.mouseX <= b.x + b.w && this.mouseY >= b.y && this.mouseY <= b.y + b.h) {
        found = b.id;
        break;
      }
    }
    this.hoveredButtonId = found;
    this.canvas.style.cursor = found ? 'pointer' : 'default';
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
          this.jumpPressed = true;
          if (code === 'Space') this.onUiAction('space-confirm');
        }
        if (code === 'ArrowDown' || code === 'KeyS') this.downPressed = true;
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ' || code === 'KeyK') this.dashPressed = true;
        if (code === 'KeyE' || code === 'KeyF') this.pepperPressed = true;
        if (code === 'KeyP' || code === 'Escape') this.onUiAction('pause');
        if (code === 'KeyR') this.onUiAction('restart');
        if (code === 'KeyM') this.onUiAction('mute');
        if (code === 'Enter') this.onUiAction('confirm');
      }
      this.keys.add(code);
      this.mouseActive = false;
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const pt = this.toLogical(e.clientX, e.clientY);
      this.mouseX = pt.x;
      this.mouseY = pt.y;
      this.mouseActive = true;
      this.updateHover();
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this.canvas.focus();
      const pt = this.toLogical(e.clientX, e.clientY);
      this.mouseX = pt.x;
      this.mouseY = pt.y;
      this.updateHover();

      if (e.button === 0) {
        if (this.hoveredButtonId) {
          this.onUiAction(this.hoveredButtonId);
          return;
        }
        this.mouseDownLeft = true;
        this.jumpPressed = true;
        this.onUiAction('canvas-click');
      } else if (e.button === 2) {
        this.dashPressed = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDownLeft = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  sample(screen) {
    let moveX = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) moveX += 1;

    if (moveX === 0 && screen === GAME_SCREEN.playing && this.mouseActive && this.mouseDownLeft) {
      if (this.mouseX < 180) moveX = -0.7;
      else if (this.mouseX > 360) moveX = 0.7;
    }

    const frame = {
      moveX,
      jumpPressed: this.jumpPressed,
      jumpHeld: this.keys.has('Space') || this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.mouseDownLeft,
      downPressed: this.downPressed,
      downHeld: this.keys.has('ArrowDown') || this.keys.has('KeyS'),
      dashPressed: this.dashPressed,
      pepperPressed: this.pepperPressed,
    };

    this.jumpPressed = false;
    this.downPressed = false;
    this.dashPressed = false;
    this.pepperPressed = false;
    return frame;
  }
}
