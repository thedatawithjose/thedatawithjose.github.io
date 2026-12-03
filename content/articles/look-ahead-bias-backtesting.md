---
title: "Look-Ahead Bias: How Your Backtest Lies to You"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "Look-ahead bias is the most common reason a backtest beats live trading. Seven concrete ways it sneaks into Python backtests, with code, and a simple test that catches most of them."
image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&h=400&fit=crop&crop=center"
---

## Look-Ahead Bias: How Your Backtest Lies to You

**Look-ahead bias** happens when a backtest uses information that was not available at the moment of the decision. The result is a strategy that trades with tomorrow's newspaper. It looks brilliant in the backtest and falls apart live.

The bias is rarely obvious. It hides in one line of pandas, a data vendor's convention, or an innocent-looking normalisation step. These are the seven forms I find most often when reviewing trading code.

### 1. Trading on the close of the bar that produced the signal

```python
# Wrong: the signal uses today's close and the trade is filled at today's close
df["signal"] = df["close"] > df["close"].rolling(20).mean()
df["returns"] = df["signal"] * df["close"].pct_change()
```

On a given bar, the signal is only known after the bar closes. Captured returns must start on the **next** bar:

```python
df["position"] = df["signal"].shift(1)  # act on the bar after the signal
df["returns"] = df["position"] * df["close"].pct_change()
```

Some platforms let you "fill on the signal bar's close". That can be realistic for end-of-day strategies with market-on-close orders, but it is an assumption you should make on purpose, not by accident.

### 2. Rolling windows that include the current bar

A breakout rule like "close above the 20-bar high" can never fire if the 20-bar high includes the current bar's high. And a stop placed at "the lowest low of the last 10 bars" is too generous if that window includes the bar you're trading.

```python
df["prior_high"] = df["high"].rolling(20).max().shift(1)
df["breakout"] = df["close"] > df["prior_high"]
```

Whenever a rolling statistic is compared with the current bar, ask: should the window end at this bar or the one before?

### 3. Normalising with the whole dataset

```python
# Wrong: mean and std come from the full history, including the future
df["zscore"] = (df["spread"] - df["spread"].mean()) / df["spread"].std()
```

This is very common in mean-reversion research. The full-sample mean tells the strategy where the spread will settle in the future. Use rolling or expanding statistics instead:

```python
mean = df["spread"].rolling(250).mean().shift(1)
std = df["spread"].rolling(250).std().shift(1)
df["zscore"] = (df["spread"] - mean) / std
```

The same applies to fitting a model. A hedge ratio or an Ornstein–Uhlenbeck parameter estimated on all the data and then used to trade that same data is look-ahead bias.

### 4. Higher timeframe data merged too early

Multi-timeframe strategies are a classic trap. Suppose you trade on 5-minute bars with a 1-hour trend filter. If the hourly bar labelled 10:00 covers 10:00–11:00, its close is only known at 11:00. Merging it onto the 10:05 bar uses 55 minutes of the future.

```python
hourly = df_5m.resample("1h", label="left", closed="left").agg(
    {"open": "first", "high": "max", "low": "min", "close": "last"}
)
# shift by one hourly bar: at 10:05 you only know the bar that closed at 10:00
hourly_known = hourly.shift(1)
df_5m = df_5m.join(hourly_known.add_prefix("h1_").reindex(df_5m.index, method="ffill"))
```

TradingView users know a version of this problem as "repainting" with `request.security`. In Python it is the same bug, just quieter.

### 5. Intrabar order of high and low

If a bar's high hits your target and its low hits your stop, a bar-based backtest doesn't know which happened first. Assuming the target was hit first is optimistic look-ahead: you are using the bar's final range to pick the better outcome.

The fix is to assume the worst case, or to resolve those bars with lower timeframe data.

### 6. Survivorship bias in the universe

Testing a stock strategy on today's S&P 500 members means you only trade companies that survived and grew enough to be in the index today. The bankrupt and delisted ones are missing. That is information from the future about who the winners were.

The same happens in crypto: a universe of "today's top 20 coins" excludes every coin that collapsed. Use point-in-time universes: the list of tradable instruments as it was on each date.

### 7. Revised and late data

Fundamental data, economic releases and even some vendor price fixes get revised. A backtest that uses the revised number on the original release date is trading on data nobody had. For anything beyond prices, store the **date the value became known**, not just the date it refers to.

### A test that catches most of these

Here's a simple and powerful check: **truncate the data and compare**.

1. Run the strategy on the full dataset and record the signal on a given date `T`.
2. Run it again on data that ends exactly at `T`.
3. The signal at `T` must be identical.

```python
def assert_no_lookahead(df, compute_signals, check_points):
    full = compute_signals(df)
    for t in check_points:
        partial = compute_signals(df.loc[:t])
        assert full.loc[t] == partial.loc[t], f"signal at {t} changes when the future is removed"
```

If removing the future changes a past signal, the signal was using the future. Run this on a few hundred random dates as part of your test suite and most of the bugs above will be caught automatically.

### The mindset

For every number your strategy uses, ask one question: **at what exact time would I have known this?** If the answer is "after the trade", the backtest is lying. It is a tedious question to ask, and it is the cheapest risk management you will ever do.
