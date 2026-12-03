---
title: "Data Integrity for Backtesting: Gaps, Bad Ticks, Timezones"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "A backtest is only as good as its data. The checks I run on historical OHLCV data before trusting any result: missing bars, bad ticks, duplicates, timezones and sessions."
image: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&h=400&fit=crop&crop=center"
---

## Data Integrity for Backtesting: Gaps, Bad Ticks, Timezones

When a backtest looks too good, the first suspect should be the data, not the strategy. A single bad tick can create a "perfect" trade. A one-hour timezone error can make a session strategy trade the wrong open. And none of these errors raise an exception. They just produce wrong numbers that look plausible.

These are the checks I run on every historical dataset before it enters a backtest.

### 1. Timestamps: one timezone, one convention

Decide two things and enforce them everywhere:

- **Store everything in UTC.** Convert to exchange time only when you need session logic.
- **Know whether a bar is labelled by its open or its close.** A 5-minute bar labelled 09:30 may cover 09:30–09:35 or 09:25–09:30, depending on the vendor.

```python
import pandas as pd


def to_utc_index(df: pd.DataFrame, source_tz: str) -> pd.DataFrame:
    out = df.copy()
    idx = pd.DatetimeIndex(out.index)
    if idx.tz is None:
        idx = idx.tz_localize(source_tz)
    out.index = idx.tz_convert("UTC")
    return out.sort_index()
```

Daylight saving time is where this goes wrong. The New York open is 14:30 UTC in winter and 13:30 UTC in summer. If your strategy hard-codes "14:30 UTC", it trades the wrong bar for about eight months a year. Session logic should use `America/New_York`, not a fixed UTC hour.

### 2. Duplicates and ordering

Merged downloads often contain the same bar twice, sometimes with slightly different values.

```python
def check_duplicates(df: pd.DataFrame) -> pd.DataFrame:
    dupes = df[df.index.duplicated(keep=False)]
    if not dupes.empty:
        print(f"{len(dupes)} rows share a timestamp")
    assert df.index.is_monotonic_increasing, "index is not sorted"
    return dupes
```

Don't drop duplicates blindly with `keep="first"`. Look at them. If two rows disagree, one source is wrong, and you need to know which.

### 3. Missing bars

A gap is not always an error. Futures close daily, equities close at night and on holidays, crypto trades all the time. The question is whether a gap is **expected**.

```python
def find_gaps(df: pd.DataFrame, freq: str = "5min") -> pd.DataFrame:
    expected = pd.Timedelta(freq)
    deltas = df.index.to_series().diff()
    gaps = deltas[deltas > expected]
    return pd.DataFrame({"gap_start": gaps.index - gaps.values, "gap_length": gaps.values})
```

For crypto, any gap is suspicious. For futures, compare gaps with the exchange calendar: the daily maintenance break and holidays are normal, a missing 40 minutes in the middle of the New York session is not.

What to do with real gaps:

- **Don't forward-fill prices across them** for signal calculation. That invents a flat market that never existed.
- **Mark them**, and make the strategy aware: an indicator that spans a gap is computed on incomplete data.

### 4. Bad ticks and impossible bars

Some errors break the basic rules of a candle. These are cheap to detect:

```python
def check_ohlc_consistency(df: pd.DataFrame) -> pd.DataFrame:
    problems = (
        (df["high"] < df[["open", "close"]].max(axis=1))
        | (df["low"] > df[["open", "close"]].min(axis=1))
        | (df["high"] < df["low"])
        | (df[["open", "high", "low", "close"]] <= 0).any(axis=1)
        | (df["volume"] < 0)
    )
    return df[problems]
```

Other errors are valid candles with absurd values, such as a wick 8% away on a quiet day. Flag bars whose range is far outside recent volatility:

```python
def flag_spikes(df: pd.DataFrame, window: int = 100, z_limit: float = 8.0) -> pd.Series:
    bar_range = (df["high"] - df["low"]) / df["close"]
    median = bar_range.rolling(window).median()
    mad = (bar_range - median).abs().rolling(window).median()
    z_score = (bar_range - median) / (1.4826 * mad)
    return z_score > z_limit
```

I use median and MAD (median absolute deviation) instead of mean and standard deviation, because the spikes themselves would inflate the standard deviation and hide.

A flagged bar is a question, not a verdict. Real crashes happen. Check flagged bars against a second data source before you remove anything.

### 5. Futures: continuous contracts and rolls

A continuous futures series is built by stitching contracts together. At each roll there is a price jump that never happened in the market.

- **Back-adjusted** series remove the jump, so returns are correct, but old prices no longer match real historic prices.
- **Unadjusted** series keep real prices, but show fake jumps at every roll.

For signal logic and P&L, use back-adjusted data or trade the individual contracts. For anything that compares to real price levels, be aware that adjusted prices are shifted.

### 6. Keep a data report with every dataset

Every dataset I use carries a small report: source, download date, timezone, bar convention, number of gaps, number of flagged bars, and what was changed. If a backtest result changes later, the first thing I compare is that report.

```python
report = {
    "source": "vendor_x",
    "timezone": "UTC",
    "bar_label": "open",
    "rows": len(df),
    "gaps": len(find_gaps(df)),
    "ohlc_errors": len(check_ohlc_consistency(df)),
    "spikes_flagged": int(flag_spikes(df).sum()),
}
```

### The rule behind all of this

Data checks feel like overhead because they produce no returns. But every check removes a way for the backtest to lie to you. Strategy research is a search for small edges, and a small edge is easily created, or destroyed, by a few bad rows.
