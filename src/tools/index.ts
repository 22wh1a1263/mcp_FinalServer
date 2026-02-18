import { z } from 'zod';
import { db } from './db/client.js';
import {
  formatCompanyProfile,
  formatFinancialReport,
  formatStockPrice,
  formatAnalystRating,
  createComparisonTable,
  McpError,
  validateRequired,
  formatCurrency,
  formatPercent
} from './utils.js';

// Tool input schemas using Zod

export const GetCompanyProfileSchema = z.object({
  identifier: z.string().describe('Company ticker symbol (e.g., "AAPL") or partial company name (e.g., "Apple")')
});

export const SearchCompaniesSchema = z.object({
  sector: z.string().optional().describe('Filter by sector (e.g., "Technology", "Healthcare")'),
  industry: z.string().optional().describe('Filter by industry (e.g., "Software", "Semiconductors")'),
  min_market_cap: z.number().optional().describe('Minimum market capitalization in USD'),
  max_market_cap: z.number().optional().describe('Maximum market capitalization in USD'),
  country: z.string().optional().describe('Filter by country code (e.g., "US", "CN")'),
  limit: z.number().min(1).max(100).default(20).describe('Maximum number of results to return (1-100, default: 20)')
});

export const GetFinancialReportSchema = z.object({
  ticker: z.string().describe('Company ticker symbol (e.g., "AAPL")'),
  fiscal_year: z.number().optional().describe('Fiscal year (e.g., 2023, 2024). Omit for all years.'),
  fiscal_quarter: z.string().optional().describe('Fiscal quarter: Q1, Q2, Q3, or Q4. Omit for all quarters.')
});

export const CompareCompaniesSchema = z.object({
  tickers: z.array(z.string()).min(2).max(5).describe('Array of 2-5 ticker symbols to compare (e.g., ["AAPL", "MSFT", "GOOGL"])'),
  metrics: z.array(z.string()).optional().describe('Metrics to compare. Options: market_cap, revenue, net_income, eps, gross_margin, operating_margin, debt_to_equity. Defaults to key metrics.')
});

export const GetStockPriceHistorySchema = z.object({
  ticker: z.string().describe('Company ticker symbol (e.g., "AAPL")'),
  start_date: z.string().optional().describe('Start date in YYYY-MM-DD format'),
  end_date: z.string().optional().describe('End date in YYYY-MM-DD format'),
  limit: z.number().min(1).max(365).default(30).describe('Maximum number of days to return (1-365, default: 30)')
});

export const GetAnalystRatingsSchema = z.object({
  ticker: z.string().describe('Company ticker symbol (e.g., "AAPL")'),
  firm: z.string().optional().describe('Filter by analyst firm name (e.g., "Goldman Sachs")')
});

export const ScreenStocksSchema = z.object({
  min_revenue: z.number().optional().describe('Minimum revenue in millions USD'),
  min_eps: z.number().optional().describe('Minimum earnings per share'),
  min_gross_margin: z.number().optional().describe('Minimum gross margin percentage'),
  max_debt_to_equity: z.number().optional().describe('Maximum debt-to-equity ratio'),
  sector: z.string().optional().describe('Filter by sector'),
  limit: z.number().min(1).max(50).default(20).describe('Maximum number of results (1-50, default: 20)')
});

export const GetSectorOverviewSchema = z.object({
  sector: z.string().describe('Sector name (e.g., "Technology", "Healthcare", "Financial Services")')
});

// Tool implementations

export const tools = {
  get_company_profile: {
    description: 'Fetch complete company profile including business information, market cap, sector, CEO, and description',
    inputSchema: zodToJsonSchema(GetCompanyProfileSchema),
    handler: async (args: z.infer<typeof GetCompanyProfileSchema>) => {
      const { identifier } = args;

      const company = await db.getCompany(identifier);

      if (!company) {
        throw new McpError(
          `Company not found: ${identifier}. Try searching with a different ticker or company name.`,
          'NOT_FOUND'
        );
      }

      const formatted = formatCompanyProfile(company);

      return {
        content: [
          {
            type: 'text',
            text: formatted
          }
        ],
        isError: false
      };
    }
  },

  search_companies: {
    description: 'Search for companies based on sector, industry, market cap range, or country. Returns a list of matching companies.',
    inputSchema: zodToJsonSchema(SearchCompaniesSchema),
    handler: async (args: z.infer<typeof SearchCompaniesSchema>) => {
      const companies = await db.searchCompanies(args);

      if (companies.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: 'No companies found matching the specified criteria. Try adjusting your search filters.'
            }
          ],
          isError: false
        };
      }

      const formatted = companies.map(c =>
        `**${c.ticker}** - ${c.name} | ${c.sector} | ${formatCurrency(c.market_cap)}`
      ).join('\n');

      const summary = `Found ${companies.length} companies:\n\n${formatted}`;

      return {
        content: [
          {
            type: 'text',
            text: summary
          }
        ],
        isError: false
      };
    }
  },

  get_financial_report: {
    description: 'Get quarterly or annual financial reports for a company including revenue, net income, EPS, margins, and cash flow',
    inputSchema: zodToJsonSchema(GetFinancialReportSchema),
    handler: async (args: z.infer<typeof GetFinancialReportSchema>) => {
      const { ticker, fiscal_year, fiscal_quarter } = args;

      const company = await db.getCompany(ticker);
      if (!company) {
        throw new McpError(
          `Company not found: ${ticker}. Please check the ticker symbol.`,
          'NOT_FOUND'
        );
      }

      const reports = await db.getFinancialReports(
        company.id,
        fiscal_year,
        fiscal_quarter
      );

      if (reports.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `No financial reports found for ${ticker}${fiscal_year ? ` in ${fiscal_year}` : ''}${fiscal_quarter ? ` ${fiscal_quarter}` : ''}.`
            }
          ],
          isError: false
        };
      }

      const formatted = reports.map(r => formatFinancialReport(r, company)).join('\n\n---\n\n');

      return {
        content: [
          {
            type: 'text',
            text: formatted
          }
        ],
        isError: false
      };
    }
  },

  compare_companies: {
    description: 'Compare 2-5 companies side-by-side on key financial metrics like revenue, net income, EPS, and margins',
    inputSchema: zodToJsonSchema(CompareCompaniesSchema),
    handler: async (args: z.infer<typeof CompareCompaniesSchema>) => {
      const { tickers, metrics = ['revenue', 'net_income', 'eps', 'gross_margin', 'operating_margin'] } = args;

      const companies = await db.getCompaniesByTickers(tickers);

      if (companies.length === 0) {
        throw new McpError(
          `No companies found for tickers: ${tickers.join(', ')}`,
          'NOT_FOUND'
        );
      }

      if (companies.length < tickers.length) {
        const found = companies.map(c => c.ticker);
        const missing = tickers.filter(t => !found.includes(t.toUpperCase()));
        throw new McpError(
          `Some companies not found: ${missing.join(', ')}. Found: ${found.join(', ')}`,
          'PARTIAL_NOT_FOUND'
        );
      }

      // Get latest financial reports
      const reportMap = new Map();
      for (const company of companies) {
        const reports = await db.getFinancialReports(company.id);
        if (reports.length > 0) {
          reportMap.set(company.id, reports[0]);
        }
      }

      const table = createComparisonTable(companies, reportMap, ['market_cap', ...metrics]);

      return {
        content: [
          {
            type: 'text',
            text: `# Company Comparison\n\n${table}`
          }
        ],
        isError: false
      };
    }
  },

  get_stock_price_history: {
    description: 'Get historical daily stock prices including open, high, low, close, and volume',
    inputSchema: zodToJsonSchema(GetStockPriceHistorySchema),
    handler: async (args: z.infer<typeof GetStockPriceHistorySchema>) => {
      const { ticker, start_date, end_date, limit } = args;

      const company = await db.getCompany(ticker);
      if (!company) {
        throw new McpError(
          `Company not found: ${ticker}. Please check the ticker symbol.`,
          'NOT_FOUND'
        );
      }

      const prices = await db.getStockPrices(company.id, start_date, end_date, limit);

      if (prices.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `No stock price data found for ${ticker} in the specified date range.`
            }
          ],
          isError: false
        };
      }

      const formatted = prices.map(formatStockPrice).join('\n');
      const latest = prices[0];
      const oldest = prices[prices.length - 1];
      const change = latest.close - oldest.close;
      const changePercent = (change / oldest.close) * 100;

      const summary = `# ${company.name} (${ticker}) - Stock Price History\n\n` +
        `**Period:** ${oldest.date} to ${latest.date} (${prices.length} trading days)\n` +
        `**Period Change:** ${change >= 0 ? '+' : ''}$${change.toFixed(2)} (${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%)\n\n` +
        formatted;

      return {
        content: [
          {
            type: 'text',
            text: summary
          }
        ],
        isError: false
      };
    }
  },

  get_analyst_ratings: {
    description: 'Get latest analyst ratings and price targets from major investment banks',
    inputSchema: zodToJsonSchema(GetAnalystRatingsSchema),
    handler: async (args: z.infer<typeof GetAnalystRatingsSchema>) => {
      const { ticker, firm } = args;

      const company = await db.getCompany(ticker);
      if (!company) {
        throw new McpError(
          `Company not found: ${ticker}. Please check the ticker symbol.`,
          'NOT_FOUND'
        );
      }

      const ratings = await db.getAnalystRatings(company.id, firm);

      if (ratings.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `No analyst ratings found for ${ticker}${firm ? ` from ${firm}` : ''}.`
            }
          ],
          isError: false
        };
      }

      const formatted = ratings.map(formatAnalystRating).join('\n');

      // Calculate consensus
      const ratingScores: Record<string, number> = {
        'Strong Buy': 5,
        'Buy': 4,
        'Overweight': 3.5,
        'Hold': 3,
        'Underweight': 2.5,
        'Sell': 2,
        'Strong Sell': 1
      };

      const avgScore = ratings.reduce((sum, r) => sum + (ratingScores[r.rating] || 3), 0) / ratings.length;
      const avgTarget = ratings.reduce((sum, r) => sum + r.target_price, 0) / ratings.length;

      let consensus = 'Hold';
      if (avgScore >= 4.5) consensus = 'Strong Buy';
      else if (avgScore >= 3.8) consensus = 'Buy';
      else if (avgScore >= 3.3) consensus = 'Overweight';
      else if (avgScore >= 2.7) consensus = 'Hold';
      else if (avgScore >= 2.2) consensus = 'Underweight';
      else consensus = 'Sell';

      const summary = `# ${company.name} (${ticker}) - Analyst Ratings\n\n` +
        `**Consensus:** ${consensus} | **Average Target Price:** $${avgTarget.toFixed(2)}\n` +
        `**Number of Ratings:** ${ratings.length}\n\n` +
        formatted;

      return {
        content: [
          {
            type: 'text',
            text: summary
          }
        ],
        isError: false
      };
    }
  },

  screen_stocks: {
    description: 'Screen stocks based on financial criteria like revenue, EPS, margins, and debt ratios',
    inputSchema: zodToJsonSchema(ScreenStocksSchema),
    handler: async (args: z.infer<typeof ScreenStocksSchema>) => {
      const results = await db.screenStocks(args);

      if (results.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: 'No stocks found matching the specified screening criteria. Try relaxing your filters.'
            }
          ],
          isError: false
        };
      }

      const formatted = results.map(r =>
        `**${r.ticker}** - ${r.name}\n` +
        `  Sector: ${r.sector} | Market Cap: ${formatCurrency(r.market_cap)}\n` +
        `  Revenue: ${formatCurrency(r.latest_report.revenue * 1e6)} | EPS: $${r.latest_report.eps.toFixed(2)} | ` +
        `Gross Margin: ${formatPercent(r.latest_report.gross_margin)} | D/E: ${r.latest_report.debt_to_equity.toFixed(2)}`
      ).join('\n\n');

      const summary = `# Stock Screening Results\n\n` +
        `Found ${results.length} stocks matching criteria:\n\n${formatted}`;

      return {
        content: [
          {
            type: 'text',
            text: summary
          }
        ],
        isError: false
      };
    }
  },

  get_sector_overview: {
    description: 'Get aggregate statistics for an entire sector including average market cap, margins, and company count',
    inputSchema: zodToJsonSchema(GetSectorOverviewSchema),
    handler: async (args: z.infer<typeof GetSectorOverviewSchema>) => {
      const { sector } = args;

      const overview = await db.getSectorOverview(sector);

      const formatted = `# ${overview.sector} Sector Overview\n\n` +
        `**Companies:** ${overview.company_count}\n` +
        `**Total Market Cap:** ${formatCurrency(overview.total_market_cap)}\n` +
        `**Average Market Cap:** ${formatCurrency(overview.avg_market_cap)}\n` +
        `**Average Gross Margin:** ${formatPercent(overview.avg_gross_margin)}\n` +
        `**Average Operating Margin:** ${formatPercent(overview.avg_operating_margin)}`;

      return {
        content: [
          {
            type: 'text',
            text: formatted
          }
        ],
        isError: false
      };
    }
  }
};

// Helper to convert Zod schema to JSON Schema
function zodToJsonSchema(schema: z.ZodType<any>): any {
  // This is a simplified converter - in production, use zod-to-json-schema package
  const shape = (schema as any)._def?.shape?.();
  if (!shape) {
    return { type: 'object', properties: {}, required: [] };
  }

  const properties: any = {};
  const required: string[] = [];

  for (const [key, value] of Object.entries(shape)) {
    const zodType = value as any;
    let propertySchema: any = { type: 'string' };

    // Map Zod types to JSON Schema types
    if (zodType._def.typeName === 'ZodString') {
      propertySchema = { type: 'string' };
    } else if (zodType._def.typeName === 'ZodNumber') {
      propertySchema = { type: 'number' };
    } else if (zodType._def.typeName === 'ZodArray') {
      propertySchema = { type: 'array', items: { type: 'string' } };
    } else if (zodType._def.typeName === 'ZodOptional') {
      continue; // Handle below
    }

    // Add description if available
    if (zodType._def.description) {
      propertySchema.description = zodType._def.description;
    }

    properties[key] = propertySchema;

    // Check if required
    if (!zodType.isOptional?.() && zodType._def.typeName !== 'ZodOptional') {
      required.push(key);
    }
  }

  return {
    type: 'object',
    properties,
    required
  };
}
