#!/usr/bin/env python3
"""Build offline data for rail-level-crossing-delay-audit from MargaGrid Gate G5 analytics."""
from __future__ import annotations

import json
from pathlib import Path

BENCH_PATH = Path.home() / "margadata" / "analytics" / "benchmarks.json"
OUT_PATH = Path(__file__).resolve().parent.parent / "web" / "data" / "crossings.json"


def main() -> None:
    b = json.loads(BENCH_PATH.read_text(encoding="utf-8"))
    spines = {s["region_id"]: s for s in b["multimodal_freight"]["multimodal_spines"]}

    def sp(rid: str) -> dict:
        s = spines.get(rid, {})
        return {
            "total_rail_km": round(float(s.get("total_rail_km", 0)), 1),
            "freight_rail_km": round(float(s.get("freight_candidate_rail_km", 0)), 1),
            "electrified_pct": round(float(s.get("electrified_rail_pct", 0)), 1),
            "lx_count": int(s.get("level_crossing_count", 0)),
            "lx_crashes": int(s.get("crashes_in_level_crossing_cells", 0)),
        }

    crossings = [
        {
            "id": "mumbai-suburban",
            "name": "Mumbai / Thane Suburban Phatak",
            "region": "India (CR / WR)",
            "currency": "INR",
            "trains_per_day": 140,
            "road_veh_per_day": 28000,
            "gate_down_sec": 240,
            "lanes": 2,
            "vot_usd_hr": 3.2,
            "fuel_usd_l": 1.24,
            "rob_capex_m_usd": 11.5,
            "fatalities_per_10yr": 4.2,
            "vsl_m_usd": 0.45,
            "spine": sp("india_national"),
            "note": "High-frequency EMU corridor: TVU exceeds 3.9M, creating severe suburban spillback and pedestrian trespass risk.",
        },
        {
            "id": "delhi-ncr-trunk",
            "name": "Delhi-NCR Trunk NH Crossing",
            "region": "India (NR)",
            "currency": "INR",
            "trains_per_day": 95,
            "road_veh_per_day": 36000,
            "gate_down_sec": 300,
            "lanes": 4,
            "vot_usd_hr": 3.0,
            "fuel_usd_l": 1.15,
            "rob_capex_m_usd": 14.0,
            "fatalities_per_10yr": 3.1,
            "vsl_m_usd": 0.45,
            "spine": sp("india_national"),
            "note": "Mixed freight + Rajdhani/Express trunk route with 5-min gate closures and heavy diesel truck idling.",
        },
        {
            "id": "kolkata-suburban",
            "name": "Kolkata Eastern Suburban Gate",
            "region": "India (ER)",
            "currency": "INR",
            "trains_per_day": 115,
            "road_veh_per_day": 21000,
            "gate_down_sec": 225,
            "lanes": 2,
            "vot_usd_hr": 2.6,
            "fuel_usd_l": 1.22,
            "rob_capex_m_usd": 9.8,
            "fatalities_per_10yr": 3.4,
            "vsl_m_usd": 0.45,
            "spine": sp("india_national"),
            "note": "Dense arterial crossing inside narrow rights-of-way where full ROB land acquisition dominates CapEx.",
        },
        {
            "id": "chicago-freight-metra",
            "name": "Chicago Freight + Metra Crossing",
            "region": "USA (Chicago)",
            "currency": "USD",
            "trains_per_day": 68,
            "road_veh_per_day": 26000,
            "gate_down_sec": 285,
            "lanes": 4,
            "vot_usd_hr": 22.0,
            "fuel_usd_l": 0.98,
            "rob_capex_m_usd": 38.0,
            "fatalities_per_10yr": 1.8,
            "vsl_m_usd": 12.5,
            "spine": sp("chicago"),
            "note": "3,425 OSM level crossings inside MargaGrid Chicago spine (39,517 crashes in LX-containing H3 cells). Long 2.5 km freight consists stall arterials.",
        },
        {
            "id": "toronto-go",
            "name": "Toronto GO Transit Corridor Crossing",
            "region": "Canada (Toronto)",
            "currency": "USD",
            "trains_per_day": 84,
            "road_veh_per_day": 29000,
            "gate_down_sec": 165,
            "lanes": 4,
            "vot_usd_hr": 20.5,
            "fuel_usd_l": 1.18,
            "rob_capex_m_usd": 45.0,
            "fatalities_per_10yr": 1.1,
            "vsl_m_usd": 8.5,
            "spine": sp("toronto"),
            "note": "752 OSM level crossings (834 crashes in LX-containing H3 cells). Frequent shorter commuter trains compress headway slack.",
        },
        {
            "id": "vancouver-port-spur",
            "name": "Vancouver Port-Spur Crossing",
            "region": "Canada (Lower Mainland)",
            "currency": "USD",
            "trains_per_day": 32,
            "road_veh_per_day": 19500,
            "gate_down_sec": 420,
            "lanes": 2,
            "vot_usd_hr": 21.0,
            "fuel_usd_l": 1.38,
            "rob_capex_m_usd": 34.0,
            "fatalities_per_10yr": 0.8,
            "vsl_m_usd": 8.5,
            "spine": sp("vancouver"),
            "note": "886 OSM level crossings across the Metro Vancouver rail spine. Slow container/grain drags keep gates down 7+ min per event.",
        },
    ]

    spine_summary = [
        {"region_id": rid, **sp(rid)}
        for rid in ["chicago", "new_york", "vancouver", "toronto", "greater_london", "singapore", "india_national"]
    ]

    payload = {
        "source": "MargaGrid Gate G5 multimodal spines & Chicago/Toronto/NYC/London snapped crash ledger (benchmarks.json)",
        "crossings": crossings,
        "spine_summary": spine_summary,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Wrote {len(crossings)} crossing archetypes + {len(spine_summary)} multimodal spines -> {OUT_PATH}")


if __name__ == "__main__":
    main()
