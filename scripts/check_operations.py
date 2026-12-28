"""Compare solver output to the frozen study without hardware-dependent fields."""
import csv
from collections import Counter
import io
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def read(text: str) -> list[dict[str, str]]:
    return [{key: value for key, value in row.items() if key not in ("search_ms", "rss_after_bytes")}
            for row in csv.DictReader(io.StringIO(text))]


def main() -> None:
    raw = subprocess.check_output(["node", "--import", "tsx", "scripts/operations.ts"],
                                  cwd=ROOT / "frontend", text=True, timeout=100)
    actual = read(raw)
    expected = read((ROOT / "docs/operations-results.csv").read_text())
    if len(expected) != 360 or len(actual) != len(expected):
        raise SystemExit("Expected 30 cases and 12 policies per case")
    for i, (a, b) in enumerate(zip(actual, expected)):
        if a != b:
            raise SystemExit(f"Row {i+2} changed. Check the search cutoff and review the input before updating.")
    pairs = Counter()
    for i in range(0, len(actual), 12):
        a, b = actual[i], actual[i+4]
        if a["policy"] != "Least isolation" or b["policy"] != "Shortest repair":
            raise SystemExit("Unexpected policy order")
        if "false" in (a["feasible"], b["feasible"]):
            pairs["conflict"] += 1
            continue
        diff = float(a["isolation_ph"]) - float(b["isolation_ph"])
        pairs["higher" if diff > 0 else "lower" if diff < 0 else "equal"] += 1
    print(f"Reproduced {len(actual)} policy rows. Against shortest repair: {dict(pairs)}")


if __name__ == "__main__":
    main()
