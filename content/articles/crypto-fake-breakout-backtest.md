---
title: "Backtesting a Fake Breakout Strategy on Crypto"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "How to turn a discretionary idea, fading false breakouts of a crypto range, into precise rules, and how to backtest it in Python without fooling yourself."
image: "https://images.unsplash.com/photo-1640340434855-6084b1f4901c?w=800&h=400&fit=crop&crop=center"
---

## Backtesting a Fake Breakout Strategy on Crypto

Every discretionary trader has seen it: price breaks above a range, breakout traders pile in, and a few candles later price is back inside the range. A **fake breakout** (or false breakout) is a move outside a range that fails to hold.

The idea of fading those moves is simple to describe and surprisingly hard to test. This article shows the process I use to turn it into rules a computer can backtest.

### Step 1: define the range without hindsight

The most common mistake is drawing the range by looking at the whole chart. A backtest must only use information available at each bar. So the range has to be computed from past bars only.

A simple, objective definition:

- **Range high** = highest high of the last `N` closed bars.
- **Range low** = lowest low of the last `N` closed bars.
- The market counts as **ranging** only if the range width is small relative to volatility, for example `range_width < k × ATR`.

```python
import pandas as pd


def add_range_features(df: pd.DataFrame, lookback: int = 48, atr_len: int = 14) -> pd.DataFrame:
    out = df.copy()
    # shift(1): the range is built from bars that are already closed
    out["range_high"] = out["high"].rolling(lookback).max().shift(1)
    out["range_low"] = out["low"].rolling(lookback).min().shift(1)

    prev_close = out["close"].shift(1)
    true_range = pd.concat(
        [out["high"] - out["low"],
         (out["high"] - prev_close).abs(),
         (out["low"] - prev_close).abs()],
        axis=1,
    ).max(axis=1)
    out["atr"] = true_range.rolling(atr_len).mean().shift(1)
    out["range_width"] = out["range_high"] - out["range_low"]
    return out
```

The `.shift(1)` calls are not decoration. Without them, the current bar's own high would be part of the range it is supposed to break, and the backtest would quietly use the future.

### Step 2: define "fake" precisely

"It broke out and came back" needs numbers. One version:

1. **Break:** the bar's high exceeds `range_high` (for a short setup).
2. **Failure:** the same bar, or one of the next `m` bars, closes back below `range_high`.
3. **Entry:** at the open of the bar after the failure close.
4. **Stop:** above the extreme of the breakout move.
5. **Target:** the middle of the range, or a fixed reward-to-risk multiple.

Each of these choices changes the results. Write them down before running anything, and keep them in the strategy's specification, so you can't quietly change them after seeing the numbers.

```python
def find_short_signals(df: pd.DataFrame, max_bars_back: int = 3, width_atr: float = 4.0) -> pd.Series:
    is_ranging = df["range_width"] < width_atr * df["atr"]
    broke_up = df["high"] > df["range_high"]

    signal = pd.Series(False, index=df.index)
    for lag in range(max_bars_back + 1):
        # a break happened `lag` bars ago, inside a valid range at that time
        break_then = broke_up.shift(lag, fill_value=False) & is_ranging.shift(lag, fill_value=False)
        # compare with the range high as it was at the break, not today's value,
        # because today's rolling high already includes the breakout bar
        level_then = df["range_high"].shift(lag)
        signal |= break_then & (df["close"] < level_then)
    return signal
```

The signal fires on the bar that closes back inside the range. The trade is entered on the **next** bar's open. That one-bar delay is what you could actually do in live trading. In the trade simulator, ignore new signals while a position is open, or one breakout can produce several entries.

### Step 3: costs are part of the strategy

Fake breakout trades are often short-term, with tight targets. That makes them very sensitive to costs. On a perpetual futures contract you pay:

- **Fees**, often 0.02%–0.06% per side depending on maker or taker.
- **Slippage**, especially on stop exits, which fill during fast moves.
- **Funding**, if you hold across funding timestamps.

A setup that targets 0.4% and pays 0.12% round trip in fees and slippage gives away almost a third of its gross profit before any losing trade. Model costs in the first backtest, not as a final adjustment.

### Step 4: simulate fills honestly

Bar data hides what happened inside the bar. If both your stop and your target are inside the same candle, you don't know which was hit first. The conservative rule is to **assume the stop was hit first**. If the strategy is only profitable under the optimistic assumption, it is not profitable.

```python
def resolve_bar(side: str, stop: float, target: float, high: float, low: float) -> str | None:
    if side == "short":
        hit_stop = high >= stop
        hit_target = low <= target
    else:
        hit_stop = low <= stop
        hit_target = high >= target
    if hit_stop:
        return "stop"  # conservative: stop wins ties
    if hit_target:
        return "target"
    return None
```

For a cleaner answer, re-test the ambiguous trades on lower timeframe data.

### Step 5: check that you found an edge, not a coincidence

A good-looking equity curve is the start of the investigation, not the end. Before trusting it:

- **Trade count.** Fewer than 100 trades says very little. A fake breakout filter can be so strict that it barely fires.
- **Out-of-sample data.** Choose parameters on one period, then test them unchanged on a later period.
- **Parameter stability.** If `lookback = 48` works but 44 and 52 lose money, you fitted noise.
- **Several symbols.** A real market behaviour should appear on BTC, ETH and other liquid pairs, not only one.
- **Compare with a baseline.** Random entries with the same stop, target and holding time show how much the "fake" filter actually adds.

### What the process gives you

Even if the final answer is "no edge", the work is not wasted. You end up with a precise specification, a reusable range detector, and an honest fill model. The next idea gets tested in hours instead of weeks.

That is the real job of quantitative development: making ideas testable, and making the test hard to cheat.
