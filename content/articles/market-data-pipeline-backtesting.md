---
title: "Building a Market Data Pipeline for Backtesting"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "A simple, reproducible market data pipeline in Python: raw downloads, validation, Parquet storage partitioned by symbol and date, incremental updates, and fast queries with DuckDB."
image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=400&fit=crop&crop=center"
---

## Building a Market Data Pipeline for Backtesting

Many research projects start with a CSV downloaded by hand. Six months later there are fifteen CSVs, nobody remembers which one fed which backtest, and two of them disagree. A market data pipeline fixes that. It doesn't need Spark or Kubernetes. For a single researcher or a small team, a few hundred lines of Python and a folder of Parquet files go a long way.

### What the pipeline must guarantee

Before choosing tools, write down the guarantees:

1. **Reproducible.** The same backtest run next month reads exactly the same data.
2. **Incremental.** Updating yesterday's bars doesn't re-download five years.
3. **Idempotent.** Running the same job twice produces the same files, not duplicates.
4. **Validated.** Bad data is caught before it reaches research code.

Everything below follows from those four lines.

### The layout: raw, clean, and a manifest

```
data/
  raw/       # exactly what the vendor returned, never edited
    bybit/BTCUSDT/2026-11-30.json
  clean/     # validated, typed, UTC, one schema
    timeframe=1m/symbol=BTCUSDT/date=2026-11-30/part.parquet
  manifest.json
```

Keeping **raw** data untouched means you can always rebuild **clean** data when you find a bug in your cleaning code. The **manifest** records what was downloaded, when, and from where.

### Step 1: extract, one day at a time

Work in daily chunks. A day is small enough to retry cheaply and large enough to be efficient.

```python
import json
from datetime import date
from pathlib import Path

RAW_DIR = Path("data/raw")


def extract_day(vendor: str, symbol: str, day: date, fetch_fn) -> Path:
    target = RAW_DIR / vendor / symbol / f"{day.isoformat()}.json"
    if target.exists():
        return target  # idempotent: never download the same day twice
    rows = fetch_fn(symbol=symbol, start=day, end=day)  # your vendor client
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix(".tmp")
    tmp.write_text(json.dumps(rows))
    tmp.rename(target)  # atomic: a crash never leaves a half-written file
    return target
```

The write-to-temp-then-rename pattern matters. If the process dies mid-write, the next run sees no file and simply downloads again, instead of trusting a corrupted one.

One exception to "never download twice": **today's** data is incomplete until the day closes. Only mark a day as final after it has ended, plus a safety margin.

### Step 2: transform into one schema

Every vendor names things differently. The clean layer has exactly one schema:

| Column | Type | Meaning |
| --- | --- | --- |
| ts | timestamp, UTC | bar open time |
| open, high, low, close | float64 | prices |
| volume | float64 | base asset volume |
| symbol | string | normalised symbol |

```python
import pandas as pd


def transform_day(raw_path: Path, symbol: str) -> pd.DataFrame:
    rows = json.loads(raw_path.read_text())
    df = pd.DataFrame(rows, columns=["ts", "open", "high", "low", "close", "volume"])
    df["ts"] = pd.to_datetime(df["ts"].astype("int64"), unit="ms", utc=True)
    numeric = ["open", "high", "low", "close", "volume"]
    df[numeric] = df[numeric].astype("float64")
    df["symbol"] = symbol
    return df.sort_values("ts").drop_duplicates("ts")
```

### Step 3: validate before loading

Validation is a gate. Data that fails stays out of the clean layer, and the failure is logged.

```python
def validate(df: pd.DataFrame, expected_rows: int) -> list[str]:
    errors = []
    if len(df) != expected_rows:
        errors.append(f"expected {expected_rows} rows, got {len(df)}")
    if (df["high"] < df[["open", "close"]].max(axis=1)).any():
        errors.append("high below open/close")
    if (df["low"] > df[["open", "close"]].min(axis=1)).any():
        errors.append("low above open/close")
    if df[["open", "high", "low", "close"]].isna().any().any():
        errors.append("missing prices")
    return errors
```

For a 24/7 crypto market, one day of 1-minute bars is 1,440 rows. For futures or equities, the expected count comes from the exchange calendar.

### Step 4: load into partitioned Parquet

Parquet is a columnar file format: compact, typed and fast to read. Partitioning by timeframe, symbol and date means a backtest on one symbol for one year only opens the files it needs.

```python
CLEAN_DIR = Path("data/clean")


def load_day(df: pd.DataFrame, timeframe: str, symbol: str, day: date) -> Path:
    folder = CLEAN_DIR / f"timeframe={timeframe}" / f"symbol={symbol}" / f"date={day.isoformat()}"
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / "part.parquet"
    df.to_parquet(target, index=False)  # overwrite: rerunning a day replaces it
    return target
```

Overwriting the whole day's file is what makes the load idempotent. There is no "append", so there are no duplicates.

### Step 5: query with DuckDB

DuckDB is an in-process SQL engine that reads Parquet directly. No database server is needed.

```python
import duckdb

bars = duckdb.sql("""
    SELECT ts, open, high, low, close, volume
    FROM read_parquet('data/clean/timeframe=1m/symbol=BTCUSDT/*/*.parquet',
                      hive_partitioning = true)
    WHERE ts >= '2026-01-01' AND ts < '2026-07-01'
    ORDER BY ts
""").df()
```

Resampling to 5-minute or 1-hour bars can also be done in SQL, which keeps the research code short.

### Step 6: pin the data version

Reproducibility needs one more piece: each backtest records which data it read. A simple approach is to hash the names and contents of the files it read and store that hash with the results.

```python
import hashlib


def data_fingerprint(paths: list[Path]) -> str:
    digest = hashlib.sha256()
    for path in sorted(paths):
        digest.update(str(path).encode())
        digest.update(path.read_bytes())
    return digest.hexdigest()[:16]
```

If two runs of the same strategy disagree, comparing fingerprints tells you immediately whether the data changed or the code did.

### Keep it boring

The best data pipeline for research is boring: daily files, one schema, a validation gate, and a manifest. Most of the value comes from the guarantees, not from the technology. Add complexity only when a real bottleneck shows up.
