export function inrToPaise(amountInr: number): number {
  return Math.round(amountInr * 100);
}

export function paiseToInr(amountPaise: number): number {
  return Number((amountPaise / 100).toFixed(2));
}
