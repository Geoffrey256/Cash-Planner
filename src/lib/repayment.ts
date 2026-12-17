/** Client-side feedback mirrors the atomic database repayment validation. */
export function validateRepayment(amount: number, balance: number): void {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter a positive repayment amount.");
  }
  if (amount > balance) {
    throw new Error("The repayment exceeds the remaining balance.");
  }
}
