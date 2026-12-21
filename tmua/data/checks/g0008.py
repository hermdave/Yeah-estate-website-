"""g0008: similar cylinders, volumes 54pi and 16pi; larger curved area 45pi."""
import sympy as sp
def check():
    k = sp.cbrt(sp.Rational(16, 54))           # length scale factor, larger -> smaller
    area = sp.nsimplify(45 * sp.pi * k**2)
    opts = {"A": 40*sp.pi/3, "B": 20*sp.pi, "C": 30*sp.pi, "D": 135*sp.pi/2, "E": 405*sp.pi/4}
    hits = [L for L, v in opts.items() if sp.simplify(area - v) == 0]
    assert len(hits) == 1, (area, hits)
    return hits[0]
