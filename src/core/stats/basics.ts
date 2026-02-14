function isPrime(num: number): boolean {
  for (let i = 2, s = Math.sqrt(num); i <= s; i++)
    if (num % i === 0) return false;
  return num > 1;
}

const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];

export function analyzeDraw(numbers: number[]) {
  return {
    sum: numbers.reduce((a, b) => a + b, 0),
    evens: numbers.filter((n) => n % 2 === 0).length,
    odds: numbers.filter((n) => n % 2 !== 0).length,
    primes: numbers.filter(isPrime).length,
    fibonacci: numbers.filter((n) => FIBONACCI.includes(n)).length,
  };
}
