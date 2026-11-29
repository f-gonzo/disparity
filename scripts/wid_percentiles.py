"""Generalized percentile partition used by the World Inequality Database."""

from decimal import Decimal

CUTS = (
    list(map(Decimal, range(100)))
    + [Decimal(i) / 10 for i in range(991, 1000)]
    + [Decimal(i) / 100 for i in range(9991, 10000)]
    + [Decimal(i) / 1000 for i in range(99991, 100000)]
    + [Decimal(100)]
)
BUCKETS = [f"p{lo}p{hi}" for lo, hi in zip(CUTS, CUTS[1:])]
BOUNDARIES = list(map(float, CUTS))
AVERAGE = "ahweal992j"


def crossing(values, target):
    """Find the first cumulative crossing, keeping the negative wealth brackets."""
    cumulative = 0
    for low, high, value in zip(BOUNDARIES, BOUNDARIES[1:], values):
        contribution = value * (high - low) / 100
        if contribution > 0 and cumulative + contribution >= target:
            return low + (high - low) * (target - cumulative) / contribution
        cumulative += contribution
    return None
