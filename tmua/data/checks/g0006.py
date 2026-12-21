"""g0006: truth of three quantified statements over the integers (finite window; witnesses stay inside it)."""
def check():
    R = range(-30, 31)
    I = all(any((x + y) % 2 == 0 for y in R) for x in R)
    II = any(all((x + y) % 2 == 0 for x in R) for y in R)
    III = any(all((x * y) % 2 == 0 for y in R) for x in R)
    combos = {"A": (0, 0, 0), "B": (1, 0, 0), "C": (0, 1, 0), "D": (0, 0, 1),
              "E": (1, 1, 0), "F": (1, 0, 1), "G": (0, 1, 1), "H": (1, 1, 1)}
    hits = [L for L, v in combos.items() if v == (I, II, III)]
    assert len(hits) == 1
    return hits[0]
