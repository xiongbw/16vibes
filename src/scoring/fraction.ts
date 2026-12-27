// Keep comparisons exact even after several different goal caps (e.g. 1/3).
function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b]
  return a
}

export class Fraction {
  readonly n: bigint
  readonly d: bigint
  constructor(n: number | bigint, d: number | bigint = 1) {
    const a = BigInt(n), b = BigInt(d)
    if (a < 0n || b <= 0n) throw new RangeError('invalid_weight')
    const divisor = gcd(a, b)
    this.n = a / divisor
    this.d = b / divisor
  }
  plus(b: Fraction) {
    return new Fraction(this.n * b.d + b.n * this.d, this.d * b.d)
  }
  over(b: Fraction) {
    return new Fraction(this.n * b.d, this.d * b.n)
  }
  atLeast(n: number, d = 1) {
    return this.n * BigInt(d) >= this.d * BigInt(n)
  }
  toString() {
    return this.d === 1n ? String(this.n) : this.n + '/' + this.d
  }
  toJSON() { return this.toString() }
}

export const zero = new Fraction(0)
export const one = new Fraction(1)
