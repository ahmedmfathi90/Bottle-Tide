/**
 * Coin bank ("piggy bank"): fills by itself over time and can be collected at any time.
 * Watching an ad fills it to the top, a limited number of times per day.
 * All tuning numbers live here.
 */
export const BANK_COINS_PER_STEP = 25;
export const BANK_STEP_MS = 60 * 60 * 1000; // one step per hour
export const BANK_MAX_STEPS = 6; // 6 x 25 = 150 coins when full
export const BANK_CAPACITY = BANK_COINS_PER_STEP * BANK_MAX_STEPS;
export const BANK_AD_FILLS_PER_DAY = 5;
/** New players start with a partly filled bank so they see how it works */
export const BANK_STARTING_STEPS = 2;

export interface BankState {
  /** Time the bank started filling from its current level (ms since epoch) */
  bankFillStartAt: number;
  /** Local date (toDateString) the ad-fill counter belongs to */
  bankAdFillsDay: string;
  bankAdFillsUsed: number;
}

export function todayKey(now: number): string {
  return new Date(now).toDateString();
}

/** Number of filled steps right now (0..BANK_MAX_STEPS) */
export function bankSteps(bank: BankState, now: number): number {
  const elapsed = Math.max(0, now - bank.bankFillStartAt);
  return Math.min(BANK_MAX_STEPS, Math.floor(elapsed / BANK_STEP_MS));
}

export function bankCoins(bank: BankState, now: number): number {
  return bankSteps(bank, now) * BANK_COINS_PER_STEP;
}

export function isBankFull(bank: BankState, now: number): boolean {
  return bankSteps(bank, now) >= BANK_MAX_STEPS;
}

/** Milliseconds until the next step is added (0 when the bank is full) */
export function msUntilNextStep(bank: BankState, now: number): number {
  if (isBankFull(bank, now)) return 0;
  const elapsed = Math.max(0, now - bank.bankFillStartAt);
  return BANK_STEP_MS - (elapsed % BANK_STEP_MS);
}

export function adFillsLeft(bank: BankState, now: number): number {
  const used = bank.bankAdFillsDay === todayKey(now) ? bank.bankAdFillsUsed : 0;
  return Math.max(0, BANK_AD_FILLS_PER_DAY - used);
}

/**
 * Where the fill clock should restart after collecting `steps` steps.
 * Progress toward the next step is kept, so collecting early never wastes time.
 */
export function fillStartAfterCollect(bank: BankState, now: number): number {
  const steps = bankSteps(bank, now);
  if (steps >= BANK_MAX_STEPS) return now;
  return bank.bankFillStartAt + steps * BANK_STEP_MS;
}
