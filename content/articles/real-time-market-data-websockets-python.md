---
title: "Real-Time Market Data in Python with WebSockets"
date: "2026-12-03"
author: "Jose Acosta"
excerpt: "How to build a WebSocket market data client for a trading bot in Python: reconnection, heartbeats, sequence gaps, and why your strategy should never talk to the socket directly."
image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&h=400&fit=crop&crop=center"
---

## Real-Time Market Data in Python with WebSockets

Most trading bots fail in production for boring reasons. Not because the signal was wrong, but because the data feed silently stopped, reconnected with a gap, or delivered a message twice. The strategy kept running on a stale view of the market.

This article walks through how I structure a WebSocket market data client in Python so that the strategy only ever sees clean, ordered, timestamped events.

### The problem: a socket is not a data feed

A WebSocket gives you a stream of bytes. A trading strategy needs something stronger:

- **Every update, in order.** A missed trade or order book delta changes the state your signals are built on.
- **Knowledge of staleness.** If no message arrived for 10 seconds, the strategy must know the price is old.
- **Recovery that does not lie.** After a reconnect you must resynchronise, not just keep appending.

So the design separates three layers: the **connection** (talks to the exchange), the **normaliser** (turns raw JSON into typed events), and the **consumer** (your strategy). They communicate through a queue.

### Layer 1: the connection loop

The connection's only job is to stay alive and push raw messages into a queue. It reconnects with exponential backoff and never blocks on slow consumers.

```python
import asyncio
import json
import random
import websockets


async def connection_loop(url: str, subscribe_msg: dict, raw_queue: asyncio.Queue) -> None:
    backoff_seconds = 1.0
    while True:
        try:
            async with websockets.connect(url, ping_interval=20, ping_timeout=20) as ws:
                await ws.send(json.dumps(subscribe_msg))
                backoff_seconds = 1.0  # reset after a successful connect
                await raw_queue.put({"type": "connected"})
                async for message in ws:
                    await raw_queue.put({"type": "message", "payload": message})
        except (websockets.ConnectionClosed, OSError) as exc:
            await raw_queue.put({"type": "disconnected", "reason": str(exc)})
        # jitter avoids every client reconnecting at the same instant
        await asyncio.sleep(backoff_seconds + random.uniform(0, 0.5))
        backoff_seconds = min(backoff_seconds * 2, 30.0)
```

Two details matter here. `ping_interval` lets the library detect a dead TCP connection that never sends a close frame. And the loop emits `connected` and `disconnected` events, so downstream code knows when the stream was interrupted.

### Layer 2: normalising and checking sequence numbers

Most exchanges attach a sequence number or update ID to each message. That number is your only proof that nothing was lost.

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class TradeEvent:
    symbol: str
    price: float
    size: float
    exchange_ts_ms: int
    sequence: int


class SequenceGap(Exception):
    pass


class TradeNormaliser:
    def __init__(self) -> None:
        self.last_sequence: dict[str, int] = {}

    def parse(self, raw: str) -> TradeEvent:
        data = json.loads(raw)
        event = TradeEvent(
            symbol=data["s"],
            price=float(data["p"]),
            size=float(data["q"]),
            exchange_ts_ms=int(data["T"]),
            sequence=int(data["t"]),
        )
        previous = self.last_sequence.get(event.symbol)
        if previous is not None and event.sequence != previous + 1:
            raise SequenceGap(f"{event.symbol}: expected {previous + 1}, got {event.sequence}")
        self.last_sequence[event.symbol] = event.sequence
        return event
```

The field names (`s`, `p`, `q`, `T`, `t`) follow a common exchange format; adapt them to your venue. Some venues number every message per symbol, others only increase the ID without guaranteeing +1 steps. Read the docs and check exactly what your exchange promises before you enforce a rule.

When a gap appears there are two honest options:

1. **Resynchronise.** Fetch a REST snapshot (for order books) or the missing trades, then continue.
2. **Mark the data as unreliable.** Flatten or pause the strategy until the state is rebuilt.

What you must not do is ignore it. An order book built on a missing delta can show a price level that no longer exists.

### Layer 3: the strategy reads events, never the socket

The consumer receives typed events from a queue. It never knows a WebSocket exists. This has a big benefit: the same strategy code can run on recorded data in a backtest and on live data in production.

```python
import time

STALE_AFTER_SECONDS = 10.0


async def strategy_loop(event_queue: asyncio.Queue) -> None:
    last_event_time = time.monotonic()
    data_is_valid = False
    while True:
        try:
            item = await asyncio.wait_for(event_queue.get(), timeout=1.0)
        except asyncio.TimeoutError:
            item = None

        now = time.monotonic()
        if item is None:
            if data_is_valid and now - last_event_time > STALE_AFTER_SECONDS:
                data_is_valid = False
                print("Feed stale: pausing new entries")
            continue

        if item["type"] in ("disconnected", "gap"):
            data_is_valid = False
            continue
        if item["type"] == "resynced":
            data_is_valid = True
            continue

        last_event_time = now
        trade: TradeEvent = item["event"]
        if data_is_valid:
            on_trade(trade)  # your signal logic lives here
```

The `data_is_valid` flag is the core idea. It is the bot's equivalent of a trader saying "my screen froze, I'm not clicking anything until it's back".

### Timestamps: exchange time vs. local time

Store both. The exchange timestamp tells you when the trade happened. Your local receive time tells you how late you saw it. The difference is your **feed latency**, and logging it is the cheapest monitoring you can add.

```python
receive_ts_ms = int(time.time() * 1000)
latency_ms = receive_ts_ms - trade.exchange_ts_ms
```

If latency jumps from 50 ms to 2,000 ms, something is wrong: your machine is overloaded, the network is congested, or the exchange is struggling. Your strategy should treat a slow feed like a stale one.

### Testing without the exchange

Because the layers are separated, you can test each one alone:

- Feed the normaliser a recorded list of messages with a deliberately skipped sequence number and assert that it raises `SequenceGap`.
- Push a `disconnected` event into the strategy queue and assert that no orders are sent until `resynced` arrives.
- Replay a day of recorded messages through the full pipeline and compare the output with a backtest on the same data.

That last check is the most valuable one. If live replay and backtest disagree on the same data, the bug is in your plumbing, not in your edge.

### Checklist

- Reconnect with exponential backoff and jitter.
- Enable WebSocket pings to detect dead connections.
- Validate sequence numbers per symbol and resynchronise on gaps.
- Track staleness and feed latency; pause entries when either is bad.
- Keep the strategy behind a queue of typed events, so it runs the same live and in backtests.

A real-time system is less about speed and more about knowing, at every moment, whether the data in front of you can be trusted.
