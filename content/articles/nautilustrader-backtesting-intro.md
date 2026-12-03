---
title: "Backtesting with NautilusTrader: A Practical Intro"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "Why an event-driven engine like NautilusTrader is worth the extra setup compared with vectorised pandas backtests, and a minimal working example: data, venue, strategy and reports."
image: "https://images.unsplash.com/photo-1518186285589-2f7649de83e0?w=800&h=400&fit=crop&crop=center"
---

## Backtesting with NautilusTrader: A Practical Intro

Vectorised backtests in pandas are perfect for exploring ideas: one line computes a signal over ten years of data. But they share a weakness. The backtest code and the live trading code are different programs, and every difference between them is a place where results can diverge.

**NautilusTrader** is an open-source, event-driven trading platform written in Rust and Python. "Event-driven" means the backtest feeds your strategy one event at a time, such as a bar, a quote or an order fill, exactly as a live market would. The same strategy class can then run live through an exchange adapter with very few changes.

This article explains when that's worth it, and walks through a minimal backtest.

### Vectorised vs. event-driven

| | Vectorised (pandas) | Event-driven (NautilusTrader) |
| --- | --- | --- |
| Speed of first idea | Minutes | Longer: more setup |
| Order types, partial fills | Approximated by hand | Simulated by the engine |
| Position and account state | You track it | The engine tracks it |
| Path to live trading | Rewrite | Same strategy class |
| Risk of look-ahead bias | High: whole columns are visible | Low: only past events exist |

My workflow uses both. Pandas to discard bad ideas quickly; an event-driven engine for the ideas that survive, before any real money is involved.

### The building blocks

A NautilusTrader backtest has four parts:

1. **Instrument**: the contract definition: symbol, tick size, lot size, currency.
2. **Venue**: the simulated exchange: account type, order management, starting balances.
3. **Data**: bars, quotes or trades, converted into Nautilus objects.
4. **Strategy**: a class that reacts to events and submits orders.

The code below was written against the 1.2xx releases. The project moves fast and import paths change between versions, so check the official documentation for the version you install.

### Step 1: engine, venue and instrument

```python
from decimal import Decimal

import pandas as pd
from nautilus_trader.backtest.engine import BacktestEngine, BacktestEngineConfig
from nautilus_trader.model.currencies import BTC, USDT
from nautilus_trader.model.data import BarType
from nautilus_trader.model.enums import AccountType, OmsType
from nautilus_trader.model.identifiers import TraderId, Venue
from nautilus_trader.model.objects import Money
from nautilus_trader.persistence.wranglers import BarDataWrangler
from nautilus_trader.test_kit.providers import TestInstrumentProvider

engine = BacktestEngine(config=BacktestEngineConfig(trader_id=TraderId("BACKTESTER-001")))

BINANCE = Venue("BINANCE")
engine.add_venue(
    venue=BINANCE,
    oms_type=OmsType.NETTING,
    account_type=AccountType.CASH,
    base_currency=None,  # multi-currency cash account
    starting_balances=[Money(100_000, USDT), Money(1, BTC)],
)

instrument = TestInstrumentProvider.btcusdt_binance()
engine.add_instrument(instrument)
```

`TestInstrumentProvider` gives a ready-made BTCUSDT spot instrument for testing. For real research, load instrument definitions from the exchange so tick sizes and fees are correct.

### Step 2: load bars

Nautilus doesn't read DataFrames directly. A *wrangler* converts them into `Bar` objects. The DataFrame needs a UTC `DatetimeIndex` and `open`, `high`, `low`, `close`, `volume` columns.

```python
df = pd.read_parquet("btcusdt_1m.parquet")  # your own validated data
bar_type = BarType.from_str("BTCUSDT.BINANCE-1-MINUTE-LAST-EXTERNAL")
bars = BarDataWrangler(bar_type, instrument).process(df)
engine.add_data(bars)
```

The bar type string reads as: instrument, step (1), aggregation (MINUTE), price type (LAST), and source (EXTERNAL, meaning the bars come from outside rather than being built by Nautilus).

### Step 3: write a strategy

A simple moving average crossover, keeping its own price history to stay version-independent:

```python
from collections import deque

from nautilus_trader.config import StrategyConfig
from nautilus_trader.model.data import Bar
from nautilus_trader.model.enums import OrderSide
from nautilus_trader.model.identifiers import InstrumentId
from nautilus_trader.trading.strategy import Strategy


class SmaCrossConfig(StrategyConfig, frozen=True):
    instrument_id: InstrumentId
    bar_type: BarType
    trade_size: Decimal
    fast: int = 20
    slow: int = 60


class SmaCross(Strategy):
    def __init__(self, config: SmaCrossConfig) -> None:
        super().__init__(config)
        self.closes: deque[float] = deque(maxlen=config.slow)
        self.prev_fast_above: bool | None = None

    def on_start(self) -> None:
        self.instrument = self.cache.instrument(self.config.instrument_id)
        self.subscribe_bars(self.config.bar_type)

    def on_bar(self, bar: Bar) -> None:
        self.closes.append(float(bar.close))
        if len(self.closes) < self.config.slow:
            return  # still warming up
        closes = list(self.closes)
        fast_ma = sum(closes[-self.config.fast:]) / self.config.fast
        slow_ma = sum(closes) / self.config.slow
        fast_above = fast_ma > slow_ma

        if self.prev_fast_above is not None and fast_above != self.prev_fast_above:
            if fast_above and self.portfolio.is_flat(self.config.instrument_id):
                order = self.order_factory.market(
                    instrument_id=self.config.instrument_id,
                    order_side=OrderSide.BUY,
                    quantity=self.instrument.make_qty(self.config.trade_size),
                )
                self.submit_order(order)
            elif not fast_above:
                self.close_all_positions(self.config.instrument_id)
        self.prev_fast_above = fast_above

    def on_stop(self) -> None:
        self.close_all_positions(self.config.instrument_id)
```

Notice what's missing: no `shift(1)`, no index alignment. The strategy only ever sees bars that have already closed, so look-ahead bias is much harder to introduce by accident.

### Step 4: run and read the reports

```python
strategy = SmaCross(SmaCrossConfig(
    instrument_id=instrument.id,
    bar_type=bar_type,
    trade_size=Decimal("0.10"),
))
engine.add_strategy(strategy)
engine.run()

fills = engine.trader.generate_order_fills_report()
positions = engine.trader.generate_positions_report()
account = engine.trader.generate_account_report(BINANCE)
print(positions.tail())

engine.reset()
engine.dispose()
```

The reports are DataFrames, so the rest of your analysis (equity curve, drawdown, trade statistics) stays in familiar pandas.

### Things to configure before trusting results

- **Fees.** Instrument definitions carry maker and taker fees. Test instruments may not match your real tier.
- **Fill model.** By default, market orders fill at the next available price. Add a `FillModel` with slippage probabilities to be more conservative.
- **Bar execution.** With bar data, the engine approximates prices inside each bar. For strategies with tight stops, quote or trade data gives more realistic fills.
- **Data quality.** The engine is only as good as the data you feed it. Validate bars before wrangling them.

### When to make the switch

Move a strategy to an event-driven engine when it has survived quick vectorised tests and you start caring about details: order types, partial exits, multiple instruments, or a path to live trading. The extra setup pays for itself the first time the live results match the backtest.
