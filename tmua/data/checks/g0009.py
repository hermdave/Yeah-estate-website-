"""g0009: area of AEF in square ABCD of side 6, BE = 4 on BC, CF = 4 on CD (shoelace)."""
from fractions import Fraction as Fr
def check():
    A, B, C, D = (0, 0), (6, 0), (6, 6), (0, 6)          # ABCD in order
    E = (6, 4)                                            # on BC, 4 from B
    F = (2, 6)                                            # on CD, 4 from C
    (x1, y1), (x2, y2), (x3, y3) = A, E, F
    area = abs(Fr(x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2), 2))
    opts = {"A": 12, "B": 14, "C": 16, "D": 18, "E": 20, "F": 26}
    hits = [L for L, v in opts.items() if v == area]
    assert len(hits) == 1, (area, hits)
    return hits[0]
