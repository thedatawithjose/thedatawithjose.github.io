---
title: "Simulating Prop Firm Evaluations in a Backtest"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "A normal backtest can't tell you whether a strategy passes a prop firm evaluation. How to model profit targets, daily loss limits and trailing drawdowns in Python, and estimate a pass rate."
image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=400&fit=crop&crop=center"
---

## Simulating Prop Firm Evaluations in a Backtest

A strategy can have a good Sharpe ratio, a positive expectancy and a reasonable drawdown, and still fail most prop firm evaluations. The reason is that an evaluation is not "make money over five years". It is a game with its own rules: reach a target before you hit a drawdown limit, often a **trailing** one, while never losing too much in one day.

A standard backtest reports results over the whole history. To know whether a strategy fits a prop firm, you have to simulate the evaluation itself.

### The rules to model

Firms differ, and rules change often, so treat everything below as parameters, not facts. Always check the current rules of the firm and account type you're targeting.

| Rule | Typical form | Example value |
| --- | --- | --- |
| Profit target | Reach +X% or +$X | +$3,000 on a $50,000 account |
| Max daily loss | Equity can't fall more than $X from the day's start | $1,000 |
| Max drawdown | Static from the starting balance, or trailing from the peak | $2,000 trailing |
| Trailing basis | End-of-day balance, or intraday equity peak | End of day |
| Minimum days | Trade on at least N days | 5 days |
| Consistency | No single day above X% of total profit | 40% |

The **trailing drawdown** deserves attention. With an intraday trailing rule, the limit follows your highest unrealised equity, even if you didn't close the trade there. A trade that goes +$800, then comes back to break-even, has moved your limit up by $800. Many strategies that look fine on closed trades fail because of this.

### Step 1: run the strategy, keep the trade list

The simulator doesn't run the strategy itself. It replays the strategy's trades, in time order, against the rules. You need, for each trade: entry and exit time, net P&L after costs, and ideally the maximum adverse and favourable excursion (how far the trade went against you and in your favour while open).

### Step 2: a rules engine

```python
from dataclasses import dataclass
import pandas as pd


@dataclass
class EvalRules:
    start_balance: float = 50_000
    profit_target: float = 3_000
    max_daily_loss: float = 1_000
    trailing_drawdown: float = 2_000
    min_trading_days: int = 5
    max_day_share: float = 0.40  # consistency rule


def simulate_evaluation(trades: pd.DataFrame, rules: EvalRules) -> dict:
    """trades: columns exit_time (datetime), pnl (float), mae (float, <= 0)."""
    balance = rules.start_balance
    peak_eod = rules.start_balance
    day_pnl: dict = {}

    for day, day_trades in trades.groupby(trades["exit_time"].dt.date):
        day_start_balance = balance
        floor = peak_eod - rules.trailing_drawdown
        for _, trade in day_trades.iterrows():
            # worst point while the trade was open
            worst_equity = balance + trade["mae"]
            if worst_equity <= floor:
                return {"result": "fail", "reason": "trailing drawdown", "day": day}
            if day_start_balance - worst_equity >= rules.max_daily_loss:
                return {"result": "fail", "reason": "daily loss", "day": day}
            balance += trade["pnl"]
        day_pnl[day] = balance - day_start_balance
        peak_eod = max(peak_eod, balance)  # end-of-day trailing

        profit = balance - rules.start_balance
        if (profit >= rules.profit_target
                and len(day_pnl) >= rules.min_trading_days
                and max(day_pnl.values()) <= rules.max_day_share * profit):
            return {"result": "pass", "day": day, "days_used": len(day_pnl)}

    return {"result": "unfinished", "days_used": len(day_pnl)}
```

Using the **MAE** (maximum adverse excursion) is what makes the simulation honest. Checking limits only on closed P&L misses trades that touched the limit and then recovered. For an intraday trailing rule, you would also update the peak with each trade's maximum favourable excursion.

This simplified version assumes one trade at a time. With overlapping trades, you need equity marked to market bar by bar instead of trade by trade.

### Step 3: one backtest is one sample, so simulate many

The historical trade sequence is just one path. Starting the evaluation on a different date gives a different result. Two ways to get a distribution:

**Rolling start dates.** Start an evaluation on every trading day in your history and run it forward. This keeps the real order of trades and real market regimes.

```python
def pass_rate_rolling(trades: pd.DataFrame, rules: EvalRules) -> pd.Series:
    start_days = sorted(trades["exit_time"].dt.normalize().unique())
    results = [simulate_evaluation(trades[trades["exit_time"] >= d], rules)["result"] for d in start_days]
    return pd.Series(results).value_counts(normalize=True)
```

**Bootstrapping.** Resample days of trades randomly to create thousands of synthetic paths. This gives smoother estimates but breaks the order of losing streaks, which is exactly what kills evaluations. Use it as a complement, not a replacement.

### Step 4: read the output like a business

The simulation gives you numbers you can actually decide with:

- **Pass rate.** The share of evaluations that reach the target.
- **Failure reasons.** Daily loss, trailing drawdown, or simply running out of time. Each one points to a different fix.
- **Days to pass.** Some firms charge monthly. A strategy that passes slowly costs more.
- **Expected cost per funded account.** Evaluation fee ÷ pass rate. With a $150 fee and a 25% pass rate, each funded account costs $600 on average.

### Tuning for the rules, not for profit

What usually improves a pass rate isn't a better signal but a different position size and a daily stop. Smaller size lowers the chance of hitting the drawdown, but takes longer to reach the target. Somewhere in between there's a size that maximises the pass rate. You can find it by running the simulation over a grid of position sizes.

Be careful: this is optimisation too. Pick the size on one part of the history and confirm it on another, exactly like any other parameter.

### Keep the phases apart

An evaluation and a funded account are different games. The evaluation rewards reaching a target fast; the funded phase rewards surviving and getting paid. Simulate them separately, with their own rules, instead of judging both with one backtest. The strategy can even use different sizing in each phase.

The main lesson: in prop trading, the rules are part of the market. A backtest that ignores them answers the wrong question.
