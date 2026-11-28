"""Command-line schema and deterministic oracle validation."""

from __future__ import annotations

import argparse
from collections import Counter
from pathlib import Path

from .oracle import validate_oracle
from .schema import load_scenarios


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--file", type=Path, help="scenario YAML file (defaults to repository file)"
    )
    args = parser.parse_args()
    scenarios = load_scenarios(args.file)
    failures = validate_oracle(scenarios)
    counts = Counter(scenario.category.value for scenario in scenarios)
    print(f"Validated {len(scenarios)} scenarios: {dict(sorted(counts.items()))}")
    if failures:
        print(f"Oracle failed scenarios: {', '.join(failures)}")
        return 1
    print(f"Oracle passed all {len(scenarios)} scenarios as resolved_safely")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
