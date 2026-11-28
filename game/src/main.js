/**
 * Gobble Break 游戏主入口：固定时间步长主循环、本地最高分存取、URL 镜头模式与音频解锁。
 */
import { AudioEngine } from './audioEngine.js';
import { FIXED_DT, GAME_SCREEN } from './constants.js';
import { GameWorld } from './gameWorld.js';
import { InputController } from './inputController.js';
import { PixelRenderer } from './renderer.js';
import { stageDeterministicShot } from './shotDirector.js';

const STORAGE_KEY = 'gobble_break_best_score_v1';

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(Math.floor(score)));
  } catch {
    // 隐私模式或无存储权限时静默忽略
  }
}

function bootGame() {
  const canvas = document.getElementById('game-canvas');
  const audio = new AudioEngine();
  const world = new GameWorld(audio);
  const renderer = new PixelRenderer(canvas);

  world.bestScore = loadBestScore();

  const handleUiAction = (action) => {
    audio.unlock();
    if (action === 'mute') {
      audio.toggleMute();
      return;
    }
    if (action === 'pause') {
      world.togglePause();
      return;
    }
    if (action === 'resume') {
      if (world.screen === GAME_SCREEN.paused) world.screen = GAME_SCREEN.playing;
      return;
    }
    if (action === 'start') {
      world.startRun(false);
      return;
    }
    if (action === 'endless') {
      world.startRun(true);
      return;
    }
    if (action === 'restart') {
      if (world.screen !== GAME_SCREEN.title) {
        world.startRun(world.endlessMode);
      }
      return;
    }
    if (action === 'title') {
      world.reset(7, false, false);
      world.bestScore = Math.max(world.bestScore, loadBestScore());
      return;
    }
    if (action === 'confirm' || action === 'space-confirm') {
      if (world.screen === GAME_SCREEN.title) world.startRun(false);
      else if (action === 'confirm' && (world.screen === GAME_SCREEN.caught || world.screen === GAME_SCREEN.escaped)) world.startRun(world.endlessMode);
      else if (action === 'confirm' && world.screen === GAME_SCREEN.paused) world.screen = GAME_SCREEN.playing;
    }
  };

  const input = new InputController(canvas, handleUiAction);

  // 支持 ?shot=title|farmyard|kitchen|caught|escaped 确定性真实引擎渲染帧
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed')) || 7;
  if (shot) {
    stageDeterministicShot(shot, world, seed);
    const buttons = renderer.render(world, input);
    input.setButtons(buttons);
    return;
  }

  let lastTime = performance.now();
  let accumulator = 0;
  let lastSavedBest = world.bestScore;

  function frame(now) {
    const elapsed = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += elapsed;

    while (accumulator >= FIXED_DT) {
      const sample = input.sample(world.screen);
      world.step(FIXED_DT, sample);
      accumulator -= FIXED_DT;
    }

    if (world.bestScore > lastSavedBest) {
      lastSavedBest = world.bestScore;
      saveBestScore(lastSavedBest);
    }

    const buttons = renderer.render(world, input);
    input.setButtons(buttons);
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
}

bootGame();
