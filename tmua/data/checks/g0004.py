"""g0004: k such that x^2 - (k+1)x + k + 4 = 0 has two distinct positive roots (tested on a fine grid)."""
from fractions import Fraction as Fr
import sympy as sp
def ok(k):
    b, c = -(k + 1), k + 4
    disc = b * b - 4 * c
    if disc <= 0:
        return False
    # both roots positive  <=>  sum > 0 and product > 0 (given real distinct roots)
    s, p = -b, c
    # confirm numerically with sympy roots
    xs = sp.solve(sp.Symbol("x")**2 + b*sp.Symbol("x") + c, sp.Symbol("x"))
    pos = all(sp.re(v) > 0 and sp.im(v) == 0 for v in xs) and len(set(xs)) == 2
    assert pos == (s > 0 and p > 0)
    return pos
def check():
    grid = [Fr(n, 4) for n in range(-60, 61)]
    truth = [ok(sp.Rational(k.numerator, k.denominator)) for k in grid]
    opts = {
        "A": lambda k: k < -3 or k > 5,
        "B": lambda k: -3 < k < 5,
        "C": lambda k: -4 < k < -3 or k > 5,
        "D": lambda k: k >= 5,
        "E": lambda k: k > 5,
        "F": lambda k: k > -1,
    }
    hits = [L for L, f in opts.items() if [f(k) for k in grid] == truth]
    assert len(hits) == 1, hits
    return hits[0]
