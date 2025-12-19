export function generateOtp(length = 4): string {
  return Math.floor(Math.pow(10, length - 1) + Math.random() * Math.pow(10, length - 1))
    .toString();
}