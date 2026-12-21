"""g0007: negation of 'f is bounded below on x > 0'.

Each option is evaluated on concrete functions over the reals, using sympy's
exact infimum/supremum on (0, oo) and (-oo, 0]. A quantified statement of the
form 'for all M there is x in S with f(x) < M' holds exactly when inf_S f = -oo,
and so on. The definition itself is evaluated directly from the infimum.
Exactly one option must agree with 'not bounded below' on every test function.
"""
import sympy as sp

x = sp.symbols("x", real=True)
POS, NONPOS = sp.Interval.open(0, sp.oo), sp.Interval(-sp.oo, 0)
FUNCS = [  # (f on x > 0, f on x <= 0)
    (x, x), (-1 / x, sp.Integer(0)), (sp.Integer(5), sp.Integer(5)), (1 / x, -x**2),
    (-x, sp.Integer(1)), (sp.sin(x), x**2), (x - 1 / x, sp.Integer(0)),
]


def check():
    rows = []
    for fp, fn in FUNCS:
        inf_p, sup_p = sp.minimum(fp, x, POS), sp.maximum(fp, x, POS)
        inf_n = sp.minimum(fn, x, NONPOS) if fn.has(x) else fn
        bounded_below = inf_p != -sp.oo
        opts = {
            "A": sup_p != sp.oo,            # exists M, f(x) < M for all x > 0
            "B": False,                     # every M bounds f strictly above: impossible (take M below f(1))
            "C": inf_p == -sp.oo,           # for every M some x > 0 has f(x) < M
            "D": inf_n == -sp.oo,           # same on x <= 0
            "E": False,                     # one x with f(x) below every real M: impossible
            "F": sup_p == sp.oo,            # for every M some x > 0 has f(x) > M
        }
        rows.append((not bounded_below, opts))
    hits = [L for L in "ABCDEF" if all(o[L] == neg for neg, o in rows)]
    assert len(hits) == 1, hits
    # every wrong option must actually differ somewhere
    assert all(any(o[L] != neg for neg, o in rows) for L in "ABCDEF" if L not in hits)
    return hits[0]
