"""Prepare or reset only the local dashboard fixture database."""

import argparse

from dashboard.data import DEMO_DB, reset, seed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()
    (reset if args.reset else seed)(DEMO_DB)
    print(f"Local FIXTURE data is ready at {DEMO_DB}")


if __name__ == "__main__":
    main()
