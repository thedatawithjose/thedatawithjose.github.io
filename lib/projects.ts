/**
 * Portfolio projects: one source for the portfolio grid, the case-study pages,
 * the sitemap and the structured data. Every claim here should be checkable in
 * the linked repository.
 */

export type ProjectCategory = 'trading' | 'risk' | 'data-engineering';

export interface CaseStudy {
  subtitle: string;
  highlights: { value: string; label: string }[];
  objective: string;
  methodIntro: string;
  method: string[];
  results: string;
  resultNote: string;
  limitations: string[];
}

export interface Project {
  slug: string;
  title: string;
  category: ProjectCategory;
  type: string;
  description: string;
  technologies: string[];
  metrics: Record<string, string>;
  image: string;
  impact: string;
  github: string;
  seoDescription: string;
  caseStudy: CaseStudy;
}

const GITHUB = 'https://github.com/thedatawithjose';

export const projects: Project[] = [
  {
    slug: 'quant-block',
    title: 'Quant Block: Guardrails for AI-Built Strategies',
    category: 'trading',
    type: 'Research Infrastructure',
    description:
      'A research harness and a fail-closed gate that stop AI coding agents from shipping strategies that only look good: look-ahead checks, a one-shot holdout and cost stress tests.',
    technologies: ['Python', 'Standard library', 'SQLite', 'unittest'],
    metrics: {
      'Look-ahead demo': '+1,723% → FAIL',
      'Clean version': '-17.3% → PASS',
      Holdout: 'Opened once',
      Tests: '49 + 34',
    },
    image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&h=600&fit=crop',
    impact: 'Validation enforced by code instead of trusting an agent’s word.',
    github: `${GITHUB}/quant-block`,
    seoDescription:
      'Causality checks, one-shot holdout and a fail-closed gate for trading strategies written with AI coding agents.',
    caseStudy: {
      subtitle: 'Quantitative Research • Backtest Validation • AI-Assisted Development',
      highlights: [
        { value: '+1,723%', label: 'Fake return from one leaky line' },
        { value: 'FAIL', label: 'Harness causality check' },
        { value: '83', label: 'Automated tests' },
      ],
      objective:
        'AI agents can write a backtest in minutes, and they can also return a strategy that peeks at future data, retries the out-of-sample test until it wins, or reports passing tests that never ran. The goal is to catch those failures with code.',
      methodIntro:
        'Two dependency-free tools: a research harness for strategy development and a gate that blocks a change when a critical check fails.',
      method: [
        'Causality check: changes the current and future bars and verifies that past decisions stay identical',
        'Walk-forward selection and cost stress tests that rerun the engine at 2x and 3x costs',
        'Final holdout recorded and frozen; a second attempt is refused',
        'Persistent attempt budgets and an append-only, tamper-evident audit log',
        'Fail-closed gate: runs the checks a project declares; agent claims never count as evidence',
      ],
      results:
        'In the included demo, the same moving-average rule runs on a zero-drift random walk. The version that reads the current bar’s close shows +1,723% and fails the causality check; the correct version shows -17.3% and passes. Across seeds 1 to 10 the leaky version always shows +1,500% to +2,350%.',
      resultNote: 'Synthetic data by design: the point is to show what the check catches',
      limitations: [
        'The causality check covers decisions at each bar’s open from closed bars, not fill timing or multi-timeframe data',
        'The gate runs on the same machine as the agent: cheating becomes detectable, not impossible',
        'Connecting a real backtester requires implementing the documented adapter',
      ],
    },
  },
  {
    slug: 'mean-reversion-ou',
    title: 'Mean Reversion OU: Walk-Forward Backtest',
    category: 'trading',
    type: 'Quantitative Research',
    description:
      'Ornstein-Uhlenbeck mean-reversion rule fitted on a trailing window at every close, with next-day fills, transaction costs and a comparison against buy and hold.',
    technologies: ['Python', 'Pandas', 'NumPy', 'Matplotlib', 'pytest', 'yfinance'],
    metrics: {
      Fit: 'Trailing 252 days',
      Execution: 'Next-day fill',
      Costs: '5 bps / trade',
      Tests: 'No look-ahead',
    },
    image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&h=600&fit=crop',
    impact: 'An honest measurement of a strategy idea, even when the answer is a loss.',
    github: `${GITHUB}/Mean_Reversion_OU`,
    seoDescription:
      'Walk-forward Ornstein-Uhlenbeck mean-reversion backtest without look-ahead, with execution delay and costs.',
    caseStudy: {
      subtitle: 'Algorithmic Trading • Statistical Modeling • Backtest Validation',
      highlights: [
        { value: '10 / 10', label: 'Profitable on true OU data' },
        { value: '4 / 10', label: 'Profitable on random walks' },
        { value: '11', label: 'Automated tests' },
      ],
      objective:
        'Measure whether a mean-reversion rule has an edge, using only data available at each decision, and report the result even if it is a loss.',
      methodIntro:
        'At each close the OU model is fitted on the previous year of prices only, and the rule trades toward the fitted mean.',
      method: [
        'Closed-form OU estimation (AR(1) fit) with the equilibrium standard deviation for entry bands',
        'Long below z = -1, short above +1, exit back at the mean; flat when a window shows no mean reversion',
        'Trades fill one day after the decision and pay 5 bps per unit traded',
        'A test changes future prices and checks that no earlier signal changes',
      ],
      results:
        'On 10 simulated series that truly mean-revert, the strategy is profitable in all 10 (median Sharpe 1.81). On 10 random walks it is profitable in 4 and loses slightly after costs. The method works; whether a real stock has an edge is an empirical question the backtest answers.',
      resultNote: 'Research project: no claim of live profitability',
      limitations: [
        'Single asset on daily closes; no pairs or spreads, where mean reversion is more often found',
        'Window and thresholds fixed by hand; testing many settings overstates future results',
        'Flat costs with no slippage, borrowing or market-impact model',
      ],
    },
  },
  {
    slug: 'edgar-sec-parser',
    title: 'EDGAR SEC Parser',
    category: 'data-engineering',
    type: 'Financial Data Engineering',
    description:
      'Ingestion of SEC fund filings (N-CSR): SGML header and inline XBRL parsing, size-based processing tiers, table extraction and a dead-letter queue, stored in PostgreSQL.',
    technologies: ['Python', 'PostgreSQL', 'SQLAlchemy', 'BeautifulSoup', 'secsgml', 'secxbrl', 'pytest'],
    metrics: {
      Formats: 'SGML / iXBRL',
      Tiers: 'By file size',
      Failures: 'Retry queue',
      CI: 'SQLite + PostgreSQL',
    },
    image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&h=600&fit=crop',
    impact: 'Traceable ingestion of messy regulatory documents, with failures isolated instead of hidden.',
    github: `${GITHUB}/edgar-sec-parser`,
    seoDescription:
      'Pipeline for SEC N-CSR filings: SGML and inline XBRL parsing, table extraction, PostgreSQL storage and retries.',
    caseStudy: {
      subtitle: 'Financial Data Engineering • Regulatory Filings • Failure Isolation',
      highlights: [
        { value: '3 tiers', label: 'Standard, limited, minimal' },
        { value: '5 retries', label: 'Exponential backoff' },
        { value: '75', label: 'Automated tests' },
      ],
      objective:
        'Turn SEC N-CSR filings, which mix an SGML header, HTML reports and inline XBRL, into structured tables that can be queried, without letting one malformed filing stop the batch.',
      methodIntro:
        'Each filing is discovered from the EDGAR daily index, downloaded and processed under a time limit that depends on its size.',
      method: [
        'SGML header: accession number, CIK, company, form, filing and period dates',
        'Tables classified by the heading before them and stored row by row with value types',
        'Inline XBRL facts stored with concept, unit, period and entity',
        'Everything for one filing saved in a single transaction; re-processing replaces it',
        'Failures go to a dead-letter queue and are retried with backoff and a lighter tier',
      ],
      results:
        'The full pipeline is tested end to end on SQLite and PostgreSQL 16 in CI, including downloads, tiers, re-processing, retries and the command line. Building the tests uncovered bugs that would have blocked every filing in production, such as daily-index dates in the wrong format.',
      resultNote: 'Not yet run against live EDGAR data from CI: network calls are faked in tests',
      limitations: [
        'Table classification is keyword-based; unrecognized tables are stored as "other"',
        'Headline figures from text are a convenience; XBRL facts are the authoritative values',
        'Timeouts rely on SIGALRM: Linux and macOS, main thread',
      ],
    },
  },
  {
    slug: 'portfolio-risk-engine',
    title: 'Portfolio Risk Analytics Engine',
    category: 'risk',
    type: 'Portfolio Risk',
    description:
      'Risk analytics engine for a client portfolio of US stocks with Treasury and gold ETFs as diversification. Done: clean data and validated target weights. In progress: portfolio risk, rebalancing rules and stress tests.',
    technologies: ['Python', 'Polars', 'Parquet', 'yfinance', 'pytest', 'mypy', 'GitHub Actions'],
    metrics: {
      Portfolio: 'Stocks + Treasuries + gold',
      Rebalancing: 'Calendar vs drift',
      Workflow: 'PR + CI',
      Formulas: 'Hand-checked',
    },
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=600&fit=crop',
    impact: 'Replacing spreadsheet risk reviews with a tested, reproducible pipeline.',
    github: `${GITHUB}/portfolio-risk-engine`,
    seoDescription:
      'Portfolio risk analytics engine for a long-only USD portfolio: data pipeline, quality checks and risk roadmap.',
    caseStudy: {
      subtitle: 'Portfolio Risk • Data Quality • Client Delivery',
      highlights: [
        { value: 'Risk', label: 'Volatility, drawdown, VaR/CVaR, risk contribution' },
        { value: 'Rebalance', label: 'Never, monthly or on weight drift, net of costs' },
        { value: 'CI', label: 'Lint, types and tests on every PR' },
      ],
      objective:
        'The client\'s investment committee reviewed portfolio risk by hand in spreadsheets. The goal is a tested, reproducible engine that shows what the portfolio holds, how much risk it carries, whether to rebalance, and how it behaves in adverse markets.',
      methodIntro:
        'Work follows the client brief milestone by milestone, each with acceptance criteria; every change goes through a pull request and CI.',
      method: [
        'Daily prices adjusted for splits and dividends, stored as Parquet',
        'Data-quality reports per ticker: missing days, invalid prices and abnormal moves',
        'Client target weights loaded and rejected when columns, tickers or totals are invalid',
        'Every formula checked against a small example calculated by hand',
        'Next — diversification: Treasury and gold ETFs alongside equities, with risk contribution per position',
        'Next — rebalancing compared three ways (never, monthly, on weight drift), including transaction costs',
      ],
      results:
        'The data pipeline and the target-weight validation are complete. Next on the roadmap: positions and market value, volatility, correlation, drawdown, VaR/CVaR and risk contribution, a rebalancing backtest, Monte Carlo and historical stress tests.',
      resultNote: 'Work in progress: status is tracked milestone by milestone in the repository',
      limitations: [
        'Risk metrics are not implemented yet',
        'Yahoo Finance data, without survivorship-bias handling',
        'Long-only USD portfolio of US stocks and ETFs only',
      ],
    },
  },
  {
    slug: 'financial-data-pipeline',
    title: 'Financial Data Pipeline',
    category: 'data-engineering',
    type: 'Financial Data Engineering',
    description:
      'ETL for crypto market data: OHLCV candles from Bybit, cleaning and validation, chronological train/test splits, Parquet files with metadata and optional TimescaleDB storage.',
    technologies: ['Python', 'Pandas', 'Parquet', 'PostgreSQL', 'TimescaleDB', 'pytest'],
    metrics: {
      Source: 'Bybit OHLCV',
      Splits: 'Chronological',
      Output: 'Parquet + metadata',
      Tests: '29 unit tests',
    },
    image: 'https://images.unsplash.com/photo-1639322537228-f710d846310a?w=800&h=600&fit=crop',
    impact: 'Clean, versioned research data before any backtest uses it.',
    github: `${GITHUB}/Financial-Data-Pipeline`,
    seoDescription:
      'Crypto OHLCV ETL: download from Bybit, validation, chronological splits, Parquet output and optional TimescaleDB.',
    caseStudy: {
      subtitle: 'Financial Data Engineering • Data Quality • Research Datasets',
      highlights: [
        { value: '7 pairs', label: 'Example configuration' },
        { value: '1m–1M', label: 'Timeframes' },
        { value: '29', label: 'Unit tests' },
      ],
      objective:
        'Backtests are only as good as their data. The goal is research datasets that are validated, split without leakage and traceable to their source.',
      methodIntro: 'A configurable batch pipeline runs per symbol and timeframe.',
      method: [
        'Downloads candles from Bybit’s public API, no key needed',
        'Checks required fields, converts timestamps to UTC and rejects invalid datasets',
        'Chronological train/test split: the test set is always later than the training set',
        'Writes full, train and test Parquet files plus a metadata file with a SHA-256 hash',
        'Reports failed assets and exits with an error instead of a false success',
      ],
      results:
        'The example configuration processes 7 pairs on timeframes from 5 minutes to 1 day. CI runs linting, formatting and the unit tests on every push.',
      resultNote: 'Database storage is optional and not covered by CI',
      limitations: [
        'One live source (Bybit); a Binance provider exists but is not wired into the pipeline',
        'Crypto only',
        'Bybit rate limits apply to long histories on small timeframes',
      ],
    },
  },
];

export function getProject(slug: string): Project {
  const project = projects.find((p) => p.slug === slug);
  if (!project) throw new Error(`Unknown project: ${slug}`);
  return project;
}

export const projectPath = (slug: string) => `/portfolio/${slug}/`;
