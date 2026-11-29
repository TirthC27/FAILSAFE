"""Print installed Flagsmith CLI help for verified commands and deployment."""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))


def main() -> int:
    executable = shutil.which("flagsmith")
    if not executable:
        print("Flagsmith CLI was not found on PATH.", file=sys.stderr)
        return 2
    commands = (
        ("--help",),
        ("flag", "--help"),
        ("flag", "list", "--help"),
        ("flag", "get", "--help"),
        ("flag", "update", "--help"),
        ("api", "--help"),
    )
    for args in commands:
        print(f"\n$ flagsmith {' '.join(args)}")
        result = subprocess.run([executable, *args], check=False, text=True)
        if result.returncode:
            print(f"CLI help command exited with {result.returncode}", file=sys.stderr)
            return result.returncode
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
