export type ClockProvider = () => Date;

let currentClock: ClockProvider = () => new Date();

export function getNow(): Date {
  return currentClock();
}

export function setClock(provider: ClockProvider): void {
  currentClock = provider;
}

export function resetClock(): void {
  currentClock = () => new Date();
}
