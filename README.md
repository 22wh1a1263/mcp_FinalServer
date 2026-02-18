# MCP Financial Server 📊

A Model Context Protocol (MCP) server that exposes financial database tools to AI assistants. Query company profiles, financial reports, stock prices, analyst ratings, and perform sophisticated stock screening across a database of 25+ companies with comprehensive financial data.

## 🎯 Overview

This MCP server provides 8 powerful tools for financial analysis:

1. **get_company_profile** - Fetch complete company information
2. **search_companies** - Search companies by sector, industry, market cap, or country
3. **get_financial_report** - Get quarterly/annual financial reports
4. **compare_companies** - Side-by-side comparison of multiple companies
5. **get_stock_price_history** - Historical daily stock prices
6. **get_analyst_ratings** - Latest analyst ratings and price targets
7. **screen_stocks** - Screen stocks based on financial criteria
8. **get_sector_overview** - Aggregate sector-level statistics

## 🏗️ Architecture

```
mcp-financial-server/
├── src/
│   ├── index.ts              # Main stdio server
│   ├── server-sse.ts         # HTTP/SSE server
│   ├── config.ts             # Configuration management
│   ├── utils.ts              # Formatting & helper functions
│   ├── db/
│   │   └── client.ts         # Supabase database client
│   └── tools/
│       └── index.ts          # MCP tool implementations
├── database/
│   ├── seed.sql              # Database schema + company data
│   └── seed_data.py          # Python script to generate financial data
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier works)
- Python 3.8+ (for database seeding)

### 1. Clone and Install

```bash
git clone https://github.com/yourusername/mcp-financial-server.git
cd mcp-financial-server
npm install
```

### 2. Set Up Supabase Database

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run `/database/seed.sql` to create tables and insert company data
3. Copy your project URL and anon key

### 3. Configure Environment

```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

```.env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
PORT=3000
```

### 4. Seed Financial Data

```bash
# Install Python dependencies
pip install supabase faker python-dotenv

# Run seed script
python database/seed_data.py
```

This generates:
- 75+ quarterly financial reports (2022-2024)
- 2000+ daily stock prices (last 120 days)
- 50+ analyst ratings from major firms

### 5. Build and Run

```bash
# Build TypeScript
npm run build

# Run with stdio transport (for Claude Desktop, Cursor, etc.)
npm start

# Or run with SSE transport (for web clients)
npm run sse
```

## 🔌 Transport Modes

### stdio (Default)

For local MCP clients like Claude Desktop:

```bash
npm start
```

### SSE (Server-Sent Events)

For remote/web clients:

```bash
npm run sse
# Server runs on http://localhost:3000
# SSE endpoint: http://localhost:3000/sse
```

Features:
- Rate limiting: 100 requests/hour per client
- CORS enabled
- Health check endpoint: `/health`

## 🛠️ Tool Documentation

### 1. get_company_profile

Fetch complete company profile by ticker or name.

**Input:**
```json
{
  "identifier": "AAPL"  // or "Apple"
}
```

**Output:** Company name, ticker, sector, industry, market cap, CEO, employee count, description

---

### 2. search_companies

Search companies with multiple filters.

**Input:**
```json
{
  "sector": "Technology",           // Optional
  "industry": "Software",           // Optional
  "min_market_cap": 100000000000,   // Optional, in USD
  "max_market_cap": 5000000000000,  // Optional
  "country": "US",                  // Optional
  "limit": 20                       // Default: 20, max: 100
}
```

**Output:** List of matching companies with key details

---

### 3. get_financial_report

Get quarterly or annual financial reports.

**Input:**
```json
{
  "ticker": "MSFT",
  "fiscal_year": 2024,    // Optional
  "fiscal_quarter": "Q3"  // Optional: Q1, Q2, Q3, Q4
}
```

**Output:** Revenue, net income, EPS, margins, debt-to-equity, free cash flow

---

### 4. compare_companies

Compare 2-5 companies side-by-side.

**Input:**
```json
{
  "tickers": ["AAPL", "MSFT", "GOOGL"],
  "metrics": ["revenue", "net_income", "eps", "gross_margin"]  // Optional
}
```

**Output:** Comparison table with selected metrics

---

### 5. get_stock_price_history

Get historical daily stock prices.

**Input:**
```json
{
  "ticker": "NVDA",
  "start_date": "2024-01-01",  // Optional, YYYY-MM-DD
  "end_date": "2024-12-31",    // Optional
  "limit": 30                   // Default: 30, max: 365
}
```

**Output:** Daily open, high, low, close, volume + period performance

---

### 6. get_analyst_ratings

Get latest analyst ratings and consensus.

**Input:**
```json
{
  "ticker": "TSLA",
  "firm": "Goldman Sachs"  // Optional, filter by firm
}
```

**Output:** Ratings, target prices, consensus, rating changes

---

### 7. screen_stocks

Screen stocks based on financial criteria.

**Input:**
```json
{
  "min_revenue": 50000,          // In millions USD
  "min_eps": 2.0,
  "min_gross_margin": 40,        // Percentage
  "max_debt_to_equity": 1.5,
  "sector": "Technology",        // Optional
  "limit": 20                    // Default: 20, max: 50
}
```

**Output:** List of stocks meeting all criteria

---

### 8. get_sector_overview

Get aggregate sector statistics.

**Input:**
```json
{
  "sector": "Healthcare"
}
```

**Output:** Company count, total/average market cap, average margins

## 📝 Example Queries

### Using with Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "financial": {
      "command": "node",
      "args": ["/path/to/mcp-financial-server/dist/index.js"],
      "env": {
        "SUPABASE_URL": "https://your-project.supabase.co",
        "SUPABASE_ANON_KEY": "your-key-here"
      }
    }
  }
}
```

Then ask Claude:
- "Compare Apple, Microsoft, and Google on revenue and margins"
- "Find technology companies with over $1T market cap"
- "Show me the stock price history for Tesla this year"
- "What's the analyst consensus on Netflix?"
- "Screen for profitable tech stocks with low debt"

## 🧪 Testing

### Using MCP Inspector

```bash
npm run build
npx @modelcontextprotocol/inspector dist/index.js
```

### Manual Testing

```bash
# Test stdio transport
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node dist/index.js

# Test SSE transport
curl http://localhost:3000/health
```

## 🔒 Security Features

- ✅ Input validation with Zod schemas
- ✅ Parameterized SQL queries (no SQL injection)
- ✅ Rate limiting on SSE transport (100 req/hour)
- ✅ Environment variable configuration
- ✅ Supabase Row Level Security (RLS) compatible
- ✅ CORS protection
- ✅ Error sanitization (no sensitive data in errors)

## 📊 Database Schema

### Tables

- **companies** - Company profiles (25 companies)
- **financial_reports** - Quarterly financials (75+ reports)
- **stock_prices** - Daily prices (2000+ records)
- **analyst_ratings** - Analyst ratings (50+ ratings)

### Indexes

Optimized indexes on:
- Company ticker, sector, industry, market_cap
- Financial report company_id, fiscal_year, fiscal_quarter
- Stock price company_id, date
- Analyst rating company_id, rating_date

## 🎓 Development

### Project Structure

- **src/index.ts** - stdio transport server
- **src/server-sse.ts** - HTTP/SSE transport server
- **src/config.ts** - Environment configuration
- **src/db/client.ts** - Database client with query methods
- **src/tools/** - MCP tool implementations
- **src/utils.ts** - Formatting and helper functions

### Adding New Tools

1. Define Zod schema in `src/tools/index.ts`
2. Implement tool handler
3. Add to `tools` export object
4. Rebuild: `npm run build`

### Code Quality

```bash
# Lint
npm run lint

# Type check
npx tsc --noEmit

# Run tests (if configured)
npm test
```

## 🐛 Troubleshooting

### "Missing Supabase configuration"

Ensure `.env` file exists with valid `SUPABASE_URL` and `SUPABASE_ANON_KEY`

### "No companies found"

Run the seed scripts:
1. `seed.sql` for company data
2. `seed_data.py` for financial/stock/rating data

### "Database query failed"

Check Supabase connection and RLS policies. For development, you can disable RLS or add policies.

### SSE connection issues

Ensure port 3000 is not in use and firewall allows connections.

## 📦 Dependencies

### Core
- `@modelcontextprotocol/sdk` - MCP protocol implementation
- `@supabase/supabase-js` - Supabase client
- `zod` - Schema validation
- `dotenv` - Environment variables

### Server (SSE)
- `express` - HTTP server
- `cors` - CORS middleware

### Development
- `typescript` - TypeScript compiler
- `tsx` - TypeScript execution
- `eslint` - Code linting

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please open an issue or PR.

## 📧 Support

For issues or questions, please open a GitHub issue.

---

Built with ❤️ using the Model Context Protocol
