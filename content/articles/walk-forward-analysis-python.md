---
title: "Walk-Forward Analysis in Python, Step by Step"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "Walk-forward analysis tests whether a strategy's optimisation process works on unseen data. How it works, how to implement it in Python, and how to read the results without fooling yourself."
image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop&crop=center"
---

## Walk-Forward Analysis in Python, Step by Step

Optimising a strategy on five years of data and reporting the best result is not a test. It is a description of the past, with parameters chosen after seeing the answer. **Walk-forward analysis** asks a better question: if I had used this optimisation process in real time, re-tuning it periodically, how would it have performed on data it had never seen?

### The idea

Split history into consecutive windows. In each step:

1. **Optimise** the parameters on an *in-sample* window (for example, 2 years).
2. **Test** the chosen parameters, unchanged, on the following *out-of-sample* window (for example, 6 months).
3. **Move forward** by the length of the out-of-sample window and repeat.

At the end, you stitch the out-of-sample pieces together. That combined equity curve is the closest thing to a live track record a backtest can produce, because every trade in it was made with parameters chosen without seeing that data.

```
|---- in-sample 1 ----|-- OOS 1 --|
         |---- in-sample 2 ----|-- OOS 2 --|
                  |---- in-sample 3 ----|-- OOS 3 --|
```

This is the **rolling** version. In the **anchored** version, every in-sample window starts at the beginning of the data and only grows. Rolling adapts faster to changing markets; anchored uses more data per optimisation.

### Step 1: generate the windows

```python
import pandas as pd


def walk_forward_windows(index: pd.DatetimeIndex, in_sample: pd.DateOffset,
                         out_of_sample: pd.DateOffset, anchored: bool = False):
    start = index[0]
    is_start = start
    is_end = start + in_sample
    while is_end + out_of_sample <= index[-1]:
        oos_end = is_end + out_of_sample
        yield (is_start, is_end), (is_end, oos_end)
        is_end = oos_end
        if not anchored:
            is_start = is_end - in_sample
```

Each window is half-open: it includes its start and excludes its end, so no bar appears in two out-of-sample segments.

### Step 2: optimise on the in-sample window

Use a simple example: a moving average crossover with two parameters. The optimisation picks the pair with the best in-sample score.

```python
from itertools import product
import numpy as np


def backtest_returns(df: pd.DataFrame, fast: int, slow: int, cost: float = 0.0005) -> pd.Series:
    fast_ma = df["close"].rolling(fast).mean()
    slow_ma = df["close"].rolling(slow).mean()
    position = (fast_ma > slow_ma).astype(float).shift(1).fillna(0.0)
    trades = position.diff().abs().fillna(0.0)
    return position * df["close"].pct_change().fillna(0.0) - trades * cost


def sharpe(returns: pd.Series, periods_per_year: int = 252) -> float:
    if returns.std() == 0:
        return -np.inf
    return np.sqrt(periods_per_year) * returns.mean() / returns.std()


def optimise(df: pd.DataFrame) -> tuple[int, int]:
    grid = [(f, s) for f, s in product(range(5, 55, 5), range(20, 220, 20)) if f < s]
    scores = {params: sharpe(backtest_returns(df, *params)) for params in grid}
    return max(scores, key=scores.get)
```

### Step 3: test out-of-sample with warm-up

Indicators need history. A 200-bar moving average computed only on the out-of-sample slice would be empty for its first 200 bars. So compute on data that includes a warm-up period before the out-of-sample start, then **keep only out-of-sample returns**.

```python
def run_walk_forward(df: pd.DataFrame, in_sample, out_of_sample, warmup_bars: int = 250):
    oos_pieces, chosen = [], []
    for (is_start, is_end), (oos_start, oos_end) in walk_forward_windows(df.index, in_sample, out_of_sample):
        train = df.loc[(df.index >= is_start) & (df.index < is_end)]
        params = optimise(train)

        oos_pos = df.index.searchsorted(oos_start)
        test_with_warmup = df.iloc[max(0, oos_pos - warmup_bars):]
        test_with_warmup = test_with_warmup.loc[test_with_warmup.index < oos_end]
        returns = backtest_returns(test_with_warmup, *params)
        oos_pieces.append(returns.loc[returns.index >= oos_start])
        chosen.append({"oos_start": oos_start, "fast": params[0], "slow": params[1]})
    return pd.concat(oos_pieces), pd.DataFrame(chosen)


oos_returns, params_log = run_walk_forward(
    daily_bars, in_sample=pd.DateOffset(years=2), out_of_sample=pd.DateOffset(months=6)
)
```

One detail is simplified here: a position open at the end of one segment is closed and possibly reopened at the start of the next. A full implementation would carry positions across segments.

### Step 4: read the results

Three outputs matter.

**The stitched out-of-sample equity curve.** This is the result. Compare its Sharpe ratio, drawdown and return with a simple benchmark such as buy-and-hold.

**Walk-forward efficiency.** Divide out-of-sample performance by in-sample performance, for example annualised return OOS ÷ annualised return IS. Values around 0.5 or higher suggest the optimisation captures something persistent. Values near zero or negative mean the in-sample results were mostly fitted noise.

**The parameter log.** Look at how the chosen parameters change from one window to the next. If the best `fast` jumps from 5 to 50 to 10, the optimisation is chasing noise, even if the combined curve looks fine. Stable parameters are a good sign.

### Common mistakes

- **Out-of-sample windows that are too short.** A few trades per window can't tell you anything. Size windows so each holds enough trades.
- **Re-running the walk-forward until it looks good.** If you change the grid, the windows or the strategy ten times and keep the best walk-forward, you've just moved the overfitting one level up. Keep a final, untouched period for the very last check.
- **Ignoring costs.** Re-optimising often tends to increase turnover. Include fees and slippage in both the optimisation and the test.
- **Optimising a fragile metric.** Maximising total return favours a few lucky trades. Sharpe, or return over drawdown with a minimum trade count, is more robust.

### What walk-forward does and doesn't prove

Walk-forward analysis doesn't prove a strategy will work. It tests something more specific and more useful: whether your **process** of choosing parameters holds up on unseen data. If it fails, you saved yourself real money. If it passes, you've earned the right to the next step: paper trading, then small live size.
