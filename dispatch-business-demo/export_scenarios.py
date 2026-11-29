"""Export three observed LaDe-D query snapshots for local demonstration."""
import json
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
ARTIFACTS = HERE.parent / "eta_route_optimization" / "artifacts" / "generated"
CITIES = {"Shanghai": "Thượng Hải", "Hangzhou": "Hàng Châu", "Chongqing": "Trùng Khánh"}
DEMO_DEADLINES = [45, 120, 75, 150, 90, 105]


def main():
    predictions = pd.read_parquet(
        ARTIFACTS / "eta_baselines_v3" / "test_predictions.parquet",
        columns=["sample_id", "query_id", "city", "selected_prediction", "historical_median"],
    )
    queries = pd.read_parquet(
        ARTIFACTS / "eta_dataset_v3" / "test.parquet",
        columns=["sample_id", "query_id", "query_dt", "accept_rank"],
    )
    scenarios = []
    for city, label in CITIES.items():
        subset = predictions.loc[predictions.city.eq(city)]
        eligible = subset.groupby("query_id").selected_prediction.agg(["size", "min", "max"])
        query_id = eligible.query("size == 6 and min < 45 and 120 < max < 240").index[0]
        snap = subset.loc[subset.query_id.eq(query_id)].merge(
            queries.loc[queries.query_id.eq(query_id), ["sample_id", "query_dt", "accept_rank"]],
            on="sample_id", validate="one_to_one",
        ).sort_values("accept_rank")
        scenario = {
            "id": city.lower(),
            "city": label,
            "checkpoint": snap.query_dt.iloc[0].isoformat(),
            "orders": [
                {
                    "id": f"Đơn {index:02d}",
                    "eta": round(float(order.selected_prediction), 3),
                    "baseline": round(float(order.historical_median), 3),
                    "due": DEMO_DEADLINES[index - 1],
                }
                for index, order in enumerate(snap.itertuples(), 1)
            ],
        }
        assert len(snap) == 6 and snap.query_dt.nunique() == 1
        scenarios.append(scenario)
    (HERE / "scenarios.json").write_text(
        json.dumps(scenarios, ensure_ascii=False, indent=2, allow_nan=False) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
