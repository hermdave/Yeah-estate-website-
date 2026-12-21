"""g0002: y = x^2 + px + q with vertex (3,-4); find the false statement."""
import sympy as sp
def check():
    x, p, q = sp.symbols("x p q")
    y = x**2 + p*x + q
    sol = sp.solve([sp.diff(y, x).subs(x, 3), y.subs(x, 3) + 4], [p, q], dict=True)[0]
    Y = sp.expand(y.subs(sol))
    roots = sorted(sp.solve(Y, x))
    meets = sp.solve(sp.Eq(Y, -4), x)
    truth = {
        "A": sol[p] == -6,
        "B": sol[q] == 5,
        "C": len(set(meets)) == 2,
        "D": Y.subs(x, 0) == 5,
        "E": sum(1 for t in range(-50, 51) if Y.subs(x, t) < 0) == 3,
        "F": len(roots) == 2 and roots[1] - roots[0] == 4,
    }
    false = [L for L, v in truth.items() if not v]
    assert len(false) == 1, truth
    return false[0]
