import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

const SOUNDS = {
  tap: require('../../assets/sounds/tap.wav'),
  pourShort: require('../../assets/sounds/pour-short.wav'),
  pourLong: require('../../assets/sounds/pour-long.wav'),
  cap1: require('../../assets/sounds/cap-1.wav'),
  cap2: require('../../assets/sounds/cap-2.wav'),
  cap3: require('../../assets/sounds/cap-3.wav'),
  cap4: require('../../assets/sounds/cap-4.wav'),
  cap5: require('../../assets/sounds/cap-5.wav'),
  cap6: require('../../assets/sounds/cap-6.wav'),
  win: require('../../assets/sounds/win.wav'),
  coin: require('../../assets/sounds/coin.wav'),
} as const;

type SoundName = keyof typeof SOUNDS;

const CAP_SOUNDS: SoundName[] = ['cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6'];

const players: Partial<Record<SoundName, AudioPlayer>> = {};

function play(name: SoundName, enabled: boolean): void {
  if (!enabled) return;
  try {
    let player = players[name];
    if (!player) {
      player = createAudioPlayer(SOUNDS[name]);
      players[name] = player;
    }
    void player.seekTo(0);
    player.play();
  } catch {
    // Sound is optional; the game keeps going without it.
  }
}

/** Soft glass clink when picking up a bottle */
export function playGlassTapSound(enabled: boolean): void {
  play('tap', enabled);
}

/** Bubbly pour sound */
export function playWaterPourSound(enabled: boolean, units = 1): void {
  play(units > 1 ? 'pourLong' : 'pourShort', enabled);
}

/**
 * Cap closing on a finished bottle. `order` is how many bottles are now
 * finished in the level; each one rings a little higher.
 */
export function playBottleCompleteSound(enabled: boolean, order = 1): void {
  const index = Math.min(Math.max(order, 1), CAP_SOUNDS.length) - 1;
  play(CAP_SOUNDS[index], enabled);
}

/** Coins added to the wallet */
export function playCoinSound(enabled: boolean): void {
  play('coin', enabled);
}

/** Confetti pop and fanfare when a level is won */
export function playWinFanfareSound(enabled: boolean): void {
  play('win', enabled);
}
