# MCP Financial Server - Complete Package

This is the complete, ready-to-use MCP Financial Server project.

## 📦 What's Included

```
mcp-financial-server-FINAL/
├── src/
│   ├── config.ts              # Environment configuration
│   ├── utils.ts               # Formatting & helper functions
│   ├── index.ts               # Main stdio server
│   ├── server-sse.ts          # HTTP/SSE server
│   ├── db/
│   │   └── client.ts          # Supabase database client
│   └── tools/
│       └── index.ts           # All 8 MCP tools
├── database/
│   ├── seed.sql               # Database schema + 25 companies
│   └── seed_data.py           # Generate financial data
├── package.json               # npm dependencies
├── tsconfig.json              # TypeScript configuration
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore file
└── README.md                  # Full documentation
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up Supabase Database

1. Create a free account at https://supabase.com
2. Create a new project
3. Go to **SQL Editor** and run `database/seed.sql`
4. Get your credentials from **Settings** → **API**

### 3. Configure Environment

```bash
# Copy the example file
cp .env.example .env

# Edit .env and add your Supabase credentials
nano .env  # or use any text editor
```

Add these values:
```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Seed Financial Data

```bash
# Install Python dependencies
pip install supabase faker python-dotenv

# Run the seed script
python database/seed_data.py
```

This creates:
- 75+ quarterly financial reports
- 2000+ daily stock prices
- 50+ analyst ratings

### 5. Build the Project

```bash
npm run build
```

### 6. Run the Server

**Option A: stdio mode (for Claude Desktop)**
```bash
npm start
```

**Option B: SSE mode (for web clients)**
```bash
npm run sse
# Server runs on http://localhost:3000
```

## 🧪 Testing

### Test with MCP Inspector
```bash
npx @modelcontextprotocol/inspector dist/index.js
```

### Manual Test
```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node dist/index.js
```

### Test a Tool
```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_company_profile","arguments":{"identifier":"AAPL"}}}' | node dist/index.js
```

## 🛠️ Available Tools

1. **get_company_profile** - Get company details by ticker/name
2. **search_companies** - Search by sector, industry, market cap
3. **get_financial_report** - Quarterly/annual financials
4. **compare_companies** - Side-by-side comparison
5. **get_stock_price_history** - Historical stock prices
6. **get_analyst_ratings** - Analyst ratings & consensus
7. **screen_stocks** - Financial screening
8. **get_sector_overview** - Sector statistics

## 📖 Full Documentation

See `README.md` for complete documentation including:
- Detailed tool documentation
- API examples
- Security features
- Troubleshooting
- Deployment guide

## 🐛 Common Issues

### "Missing Supabase configuration"
- Make sure `.env` file exists with valid credentials
- Check that values don't have quotes or extra spaces

### "No companies found"
- Run `database/seed.sql` in Supabase SQL Editor
- Run `python database/seed_data.py`

### "Module not found"
- Run `npm install` to install dependencies
- Make sure you're using Node.js 18+

## 📝 Next Steps

1. ✅ Install dependencies
2. ✅ Configure Supabase
3. ✅ Seed database
4. ✅ Build project
5. ✅ Test with MCP Inspector
6. 🚀 Use with Claude Desktop or integrate into your app

## 🤝 Support

For detailed help, see the main README.md file in this directory.

---

**Ready to use with Claude Desktop, Cursor, or any MCP-compatible client!**
