"""g0003: minimum of (x^2-2x)^2 + 4(x^2-2x) + 1 over the reals (calculus, exact)."""
import sympy as sp
def check():
    x = sp.symbols("x", real=True)
    f = (x**2 - 2*x)**2 + 4*(x**2 - 2*x) + 1
    crit = sp.solve(sp.diff(f, x), x)
    m = min(f.subs(x, c) for c in crit)          # quartic with positive leading coefficient: global min at a critical point
    assert all(f.subs(x, sp.Rational(t, 7)) >= m for t in range(-70, 71))
    opts = {"A": -5, "B": -3, "C": -2, "D": 1, "E": 6}
    hits = [L for L, v in opts.items() if sp.simplify(m - v) == 0]
    assert len(hits) == 1, (m, hits)
    return hits[0]
