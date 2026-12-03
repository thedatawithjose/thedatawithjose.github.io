---
title: "Pine Script to Python: Porting a TradingView Strategy"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "How to convert a TradingView Pine Script strategy to Python without changing its behaviour: series and history, built-in functions like ta.rma, order execution rules, and how to verify that both versions match."
image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&h=400&fit=crop&crop=center"
---

## Pine Script to Python: Porting a TradingView Strategy

TradingView is a great place to sketch a strategy. Sooner or later, though, you want more: tests over thousands of symbols, custom fill models, portfolio-level risk, or automated execution through a broker API. That means porting the Pine Script to Python.

The hard part is not syntax. It is making sure the Python version **behaves exactly like the original**. Small differences in how indicators start, how history is indexed, or when orders fill can change results completely. This is the process I follow.

### 1. Understand Pine's execution model

Pine Script runs your code **once per bar**, from the first bar to the last. Every variable is a *series*: it has a value on every bar, and `x[1]` means "the value of x on the previous bar".

In Python with pandas, you usually compute a whole column at once. The translation of `x[1]` is `x.shift(1)`:

| Pine Script | pandas |
| --- | --- |
| `close[1]` | `df["close"].shift(1)` |
| `ta.highest(high, 20)` | `df["high"].rolling(20).max()` |
| `ta.sma(close, 20)` | `df["close"].rolling(20).mean()` |
| `ta.crossover(a, b)` | `(a > b) & (a.shift(1) <= b.shift(1))` |
| `na` | `NaN` |

Strategies with state, such as trailing stops that depend on the position, or `var` variables that persist across bars, are often easier to port as an explicit bar-by-bar loop. Readability beats cleverness here.

### 2. Match the built-in indicators exactly

This is where most ports silently diverge. Pine's indicators have specific definitions:

- **`ta.rma`** is Wilder's moving average: an exponential average with `alpha = 1 / length`, seeded with a simple average of the first `length` values.
- **`ta.rsi`** and **`ta.atr`** use `ta.rma`, not a simple or standard exponential average.
- **`ta.ema`** uses `alpha = 2 / (length + 1)`, also seeded with an SMA.

Here is a faithful `rma`:

```python
import numpy as np
import pandas as pd


def pine_rma(series: pd.Series, length: int) -> pd.Series:
    values = series.to_numpy(dtype="float64")
    out = np.full(len(values), np.nan)
    alpha = 1.0 / length
    valid = ~np.isnan(values)
    first = int(np.argmax(valid))  # first non-NaN position
    if valid.sum() < length:
        return pd.Series(out, index=series.index)
    seed_end = first + length
    out[seed_end - 1] = values[first:seed_end].mean()
    for i in range(seed_end, len(values)):
        out[i] = alpha * values[i] + (1 - alpha) * out[i - 1]
    return pd.Series(out, index=series.index)


def pine_atr(df: pd.DataFrame, length: int = 14) -> pd.Series:
    prev_close = df["close"].shift(1)
    true_range = pd.concat(
        [df["high"] - df["low"], (df["high"] - prev_close).abs(), (df["low"] - prev_close).abs()],
        axis=1,
    ).max(axis=1)
    true_range.iloc[0] = df["high"].iloc[0] - df["low"].iloc[0]  # Pine uses high - low on the first bar
    return pine_rma(true_range, length)
```

Using `pandas.ewm(span=14)` instead would give an ATR with a different smoothing and starting value. The difference fades over time, but in the first few hundred bars, and in any stop distance derived from ATR, it changes trades.

### 3. Translate the order execution rules

By default, a Pine `strategy()` evaluates on the **close** of each bar and fills market orders at the **open of the next bar**. Your Python backtest must do the same:

```python
df["long_signal"] = crossover(df["fast"], df["slow"])
df["entry_price"] = df["open"].shift(-1)  # filled at the next bar's open
```

Note the `shift(-1)` here: it looks forward, but that's correct, because it only describes *when* the fill happens, after the decision. The decision itself must use only data up to the current close.

Also check these `strategy()` settings, because each changes results:

- `process_orders_on_close`: fills on the same bar's close instead of the next open.
- `calc_on_every_tick`: recalculates inside the bar in real time; backtests on historical bars don't.
- `commission_type`, `commission_value` and `slippage`: copy them exactly.
- `pyramiding`: how many entries in the same direction are allowed.
- Stop and limit orders: TradingView uses rules to guess the price path inside a bar. Decide your own rule and document the difference.

### 4. Watch for `request.security`

Multi-timeframe Pine code with `request.security(..., lookahead=barmerge.lookahead_on)` can use future data on historical bars. If the original strategy does that, a correct Python port will perform **worse**, and that is the right answer. Port the honest version, then explain why the numbers dropped.

### 5. Verify bar by bar

Never trust a port because the final profit looks similar. Export data from TradingView and compare values on every bar.

1. Add `plot()` calls for every indicator and signal in the Pine script.
2. Export the chart data from TradingView to CSV (it includes the plotted values).
3. Run the Python version on the **same OHLC rows** from that export.
4. Compare column by column.

```python
tv = pd.read_csv("tradingview_export.csv")
py = compute_indicators(tv[["time", "open", "high", "low", "close"]])

diff = (py["atr"] - tv["ATR"]).abs()
first_bad = diff[diff > 1e-6].index.min()
print("first mismatch at row:", first_bad)
```

Then compare the list of trades: entry time, exit time, direction and price. When the first mismatching bar is found, the bug is almost always within a few lines of code: a missing shift, a different seed, or a different fill rule.

### What you gain

Once both versions match, the Python port becomes the reference. You can run it on years of data across many markets, add realistic costs and risk rules, test parameter stability, and connect it to a broker. TradingView stays useful for visual inspection, and you know both tools tell the same story.
