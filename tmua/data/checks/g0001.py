"""g0001: integer k with 2x^2 + kx + 8 = 0 having no real roots (brute force)."""
def check():
    n = sum(1 for k in range(-200, 201) if k * k - 4 * 2 * 8 < 0)
    opts = {"A": 7, "B": 8, "C": 11, "D": 14, "E": 15, "F": 17}
    hits = [L for L, v in opts.items() if v == n]
    assert len(hits) == 1, hits
    return hits[0]
