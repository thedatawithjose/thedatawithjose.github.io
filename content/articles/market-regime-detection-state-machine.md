---
title: "Market Regime Detection with a State Machine"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "Trend strategies lose money in ranges, and range strategies lose money in trends. How to classify the market into explicit regimes with a state machine in Python, with hysteresis to stop it flickering."
image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&h=400&fit=crop&crop=center"
---

## Market Regime Detection with a State Machine

Most strategies only work in one kind of market. A breakout system shines in trends and bleeds in ranges. A mean-reversion system does the opposite. Discretionary traders adapt without thinking: they look at the chart and say "this is ranging, I'll fade the edges". A systematic strategy needs that judgement written down.

A **regime filter** is that judgement in code. This article shows how I build one as a **state machine**: a small set of named states, with explicit rules for moving between them.

### Why a state machine and not just an indicator?

The quick version of a regime filter is a single threshold: "trend if ADX > 25". It works poorly for two reasons:

1. **It flickers.** When the indicator hovers around 25, the regime switches back and forth every few bars, and the strategy turns on and off constantly.
2. **It has no memory.** A market that was trending up and has just started to stall is not the same as a market that has been flat for weeks. A single threshold can't tell them apart.

A state machine solves both. States have memory, and transitions can require confirmation.

### The states

Four states are enough for most uses:

| State | Meaning | Typical strategy behaviour |
| --- | --- | --- |
| UP | Directional move up | Allow trend longs, block fades |
| DOWN | Directional move down | Allow trend shorts, block fades |
| RANGE | No persistent direction | Allow mean reversion, block breakouts |
| TRANSITION | A previous regime is ending, the next isn't confirmed | Reduce size or stand aside |

The TRANSITION state is the important one. It is the systematic version of "I'm not sure what's happening, so I'm not trading".

### The measurement: efficiency ratio

To decide whether price is moving with purpose, I use **Kaufman's efficiency ratio (ER)**:

```
ER = |close(t) − close(t − n)| / Σ |close(i) − close(i − 1)|  over the last n bars
```

The numerator is the net distance travelled. The denominator is the total distance travelled, counting every zig and zag. An ER near 1 means price went almost straight in one direction. An ER near 0 means a lot of movement that went nowhere: a range.

```python
import pandas as pd


def efficiency_ratio(close: pd.Series, length: int = 20) -> pd.Series:
    net_move = (close - close.shift(length)).abs()
    total_path = close.diff().abs().rolling(length).sum()
    return net_move / total_path


def direction(close: pd.Series, length: int = 20) -> pd.Series:
    return (close - close.shift(length)).apply(lambda x: 1 if x > 0 else (-1 if x < 0 else 0))
```

ER has a nice property for trading: it's scale-free. The same thresholds work on BTC and on EURUSD, because it measures shape, not size.

### The transitions

The rules use two thresholds instead of one. This gap is called **hysteresis**, the same principle a thermostat uses to avoid switching on and off every second.

- **Enter a trend** (UP or DOWN) when ER > `trend_on` for `confirm` consecutive bars, in a consistent direction.
- **Leave a trend** into TRANSITION when ER < `trend_off`, a lower value.
- **Enter RANGE** from TRANSITION when ER < `range_on` for `confirm` consecutive bars.
- **Leave RANGE** into TRANSITION when ER > `trend_off`.

```python
from dataclasses import dataclass
from enum import Enum


class Regime(Enum):
    UP = "UP"
    DOWN = "DOWN"
    RANGE = "RANGE"
    TRANSITION = "TRANSITION"


@dataclass
class RegimeParams:
    trend_on: float = 0.45
    trend_off: float = 0.30
    range_on: float = 0.20
    confirm: int = 3


class RegimeMachine:
    def __init__(self, params: RegimeParams) -> None:
        self.p = params
        self.state = Regime.TRANSITION
        self.trend_count = 0
        self.range_count = 0

    def update(self, er: float, dir_: int) -> Regime:
        # count consecutive bars meeting each entry condition
        self.trend_count = self.trend_count + 1 if er > self.p.trend_on and dir_ != 0 else 0
        self.range_count = self.range_count + 1 if er < self.p.range_on else 0

        if self.state in (Regime.UP, Regime.DOWN):
            same_direction = (self.state == Regime.UP) == (dir_ > 0)
            if er < self.p.trend_off or not same_direction:
                self.state = Regime.TRANSITION
        elif self.state == Regime.RANGE:
            if er > self.p.trend_off:
                self.state = Regime.TRANSITION
        else:  # TRANSITION
            if self.trend_count >= self.p.confirm:
                self.state = Regime.UP if dir_ > 0 else Regime.DOWN
            elif self.range_count >= self.p.confirm:
                self.state = Regime.RANGE
        return self.state


def classify(df: pd.DataFrame, length: int = 20, params: RegimeParams = RegimeParams()) -> pd.Series:
    er = efficiency_ratio(df["close"], length)
    dirs = direction(df["close"], length)
    machine = RegimeMachine(params)
    states = []
    for er_value, dir_value in zip(er, dirs):
        if pd.isna(er_value):
            states.append(None)
            continue
        states.append(machine.update(float(er_value), int(dir_value)).value)
    # the regime is known at the close; use it from the next bar on
    return pd.Series(states, index=df.index).shift(1)
```

A trend can never jump straight into a range or into the opposite trend. It always passes through TRANSITION first. That one rule removes most of the noise.

### Testing the classifier

A regime filter is a model, and models need checking. Three tests I run:

**1. Does it agree with your eyes?** Plot the states as background colours on a chart and scroll through a few hundred days. If it calls an obvious trend a range, the thresholds or the length are wrong. This isn't rigorous, but it catches nonsense fast.

**2. Does it separate behaviour?** The point of a regime is that the market behaves differently in each one. Measure that directly: for each state, what are the average forward returns, and how often does a breakout continue versus reverse?

```python
df["regime"] = classify(df)
df["fwd_return"] = df["close"].pct_change(10).shift(-10)
print(df.groupby("regime")["fwd_return"].agg(["mean", "std", "count"]))
```

If all four rows look the same, the filter doesn't add information, however good it looks on a chart.

**3. Does it improve a strategy out of sample?** Run your strategy with and without the filter, choosing thresholds on one period and testing on another. A filter that only helps in-sample is just another overfitted parameter.

### Variations

- **Swing structure instead of ER.** Higher highs and higher lows for UP, lower highs and lower lows for DOWN, and a break of the last protected swing as the trigger for TRANSITION. Closer to how discretionary traders read trends, and harder to code well.
- **Higher timeframe regime.** Classify the regime on 1-hour bars and trade on 5-minute bars. Merge carefully: the hourly state is only known when the hourly bar closes.
- **Volatility as a second axis.** Trend and range in low volatility behave very differently from the same regimes in high volatility. Splitting each state by volatility gives a richer map.

### The takeaway

Explicit states turn a vague feeling, "this market is choppy", into something you can test, log and improve. The strategy no longer has to work everywhere. It only has to work in the regime it was built for, and know when it isn't in it.
