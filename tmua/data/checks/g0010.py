"""g0010: cone of height 12, water depth 6 vertex-down; depth after turning vertex-up."""
import sympy as sp
def check():
    H = 12
    h = sp.symbols("h", positive=True)
    water = sp.Rational(6, H)**3                          # fraction of the volume that is water
    # vertex up: air is a similar cone at the top of height H - d, filling (1 - water)
    d = sp.solve(sp.Eq(((H - h) / H)**3, 1 - water), h)
    d = [v for v in d if v.is_real and 0 < v < H][0]
    opts = {"A": sp.Rational(3, 2), "B": 6, "C": 12 - 6*sp.cbrt(7), "D": 6*sp.cbrt(7), "E": 12 - 3*sp.sqrt(14)}
    hits = [L for L, v in opts.items() if abs(sp.N(d - v, 40)) < 1e-30]
    assert len(hits) == 1, (d, hits)
    return hits[0]
