import math
import json

HORIZON = 14

def forecast(history, weighted=True):
    history = history[-90:]

    # Synthetic assumption: one order per positive-demand day.
    order_count = sum(day > 0 for day in history)
    distinct_order_days = order_count

    if (
        len(history) < 28
        or order_count < 5
        or distinct_order_days < 4
    ):
        return None

    historical_average = sum(history) / len(history)
    recent_average = sum(history[-28:]) / 28

    daily = (
        0.6 * recent_average
        + 0.4 * historical_average
        if weighted
        else historical_average
    )

    return math.ceil(round(daily, 4) * HORIZON)


def evaluate(series, weighted):
    results = []

    for cutoff in range(90, len(series) - HORIZON + 1, 14):
        history = series[:cutoff]
        actual = sum(series[cutoff:cutoff + HORIZON])
        predicted = forecast(history, weighted)

        if predicted is None:
            continue

        results.append({
            "actual": actual,
            "predicted": predicted,
            "error": predicted - actual,
        })

    if not results:
        return {"status": "insufficient_data"}

    errors = [row["error"] for row in results]
    actual_total = sum(row["actual"] for row in results)

    return {
        "evaluated_windows": len(results),
        "mae": round(
            sum(abs(e) for e in errors) / len(errors), 3
        ),
        "rmse": round(
            math.sqrt(
                sum(e * e for e in errors) / len(errors)
            ), 3
        ),
        "wape_percent": round(
            100 * sum(abs(e) for e in errors) / actual_total,
            2
        ) if actual_total else None,
        "windows": results,
    }


scenarios = {
    "stable_demand": [
        2 for day in range(180)
    ],
    "increasing_demand": [
        1 + day // 30 for day in range(180)
    ],
    "decreasing_demand": [
        max(1, 6 - day // 30) for day in range(180)
    ],
    "intermittent_demand": [
        7 if day % 7 == 0 else 0
        for day in range(180)
    ],
    "sudden_demand_change": [
        1 if day < 120 else 5
        for day in range(180)
    ],
}

report = {
    "data_source": "synthetic",
    "forecast_horizon": HORIZON,
    "results": {},
}

for name, series in scenarios.items():
    report["results"][name] = {
        "weighted_model": evaluate(series, True),
        "historical_average": evaluate(series, False),
    }

print(json.dumps(report, indent=2))
