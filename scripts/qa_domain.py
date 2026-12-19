#!/usr/bin/env python3
"""Domain QA invariants for rail-level-crossing-delay-audit."""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "web" / "data" / "crossings.json"


def main() -> None:
    d = json.loads(DATA.read_text(encoding="utf-8"))
    assert len(d["crossings"]) == 6
    assert len(d["spine_summary"]) == 7
    chi = next(s for s in d["spine_summary"] if s["region_id"] == "chicago")
    assert chi["lx_crashes"] == 39517 and chi["lx_count"] == 3425
    for c in d["crossings"]:
        assert c["trains_per_day"] > 0 and c["road_veh_per_day"] > 0
        assert c["rob_capex_m_usd"] > 0
    print(f"OK: {len(d['crossings'])} crossings, Chicago 39,517 LX-cell crashes verified")


if __name__ == "__main__":
    main()
