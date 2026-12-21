"""g0005: negation of 'every student owns a bicycle or a scooter'; checked in every world of 1-4 students."""
from itertools import product
def check():
    opts = {
        "A": lambda W: all(not b and not s for b, s in W),
        "B": lambda W: any(not b and not s for b, s in W),
        "C": lambda W: any(not b or not s for b, s in W),
        "D": lambda W: any(b and s for b, s in W),
        "E": lambda W: any(not b for b, s in W),
        "F": lambda W: all(not b or not s for b, s in W),
    }
    worlds = [W for n in range(1, 5) for W in product(product([False, True], repeat=2), repeat=n)]
    neg = lambda W: not all(b or s for b, s in W)
    hits = [L for L, f in opts.items() if all(f(W) == neg(W) for W in worlds)]
    assert len(hits) == 1, hits
    return hits[0]
