import { Company, FinancialReport, StockPrice, AnalystRating } from './db/client.js';

/**
 * Format large numbers with commas and suffixes (B for billions, M for millions)
 */
export function formatCurrency(value: number, decimals: number = 2): string {
  if (value >= 1e9) {
    return `$${(value / 1e9).toFixed(decimals)}B`;
  } else if (value >= 1e6) {
    return `$${(value / 1e6).toFixed(decimals)}M`;
  } else if (value >= 1e3) {
    return `$${(value / 1e3).toFixed(decimals)}K`;
  }
  return `$${value.toFixed(decimals)}`;
}

/**
 * Format percentage values
 */
export function formatPercent(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Format company profile for display
 */
export function formatCompanyProfile(company: Company): string {
  return `
# ${company.name} (${company.ticker})

**Sector:** ${company.sector} | **Industry:** ${company.industry}
**Market Cap:** ${formatCurrency(company.market_cap)}
**Country:** ${company.country} | **Founded:** ${company.founded_year}
**CEO:** ${company.ceo} | **Employees:** ${company.employees.toLocaleString()}

${company.description || 'No description available.'}
`.trim();
}

/**
 * Format financial report for display
 */
export function formatFinancialReport(report: FinancialReport, company?: Company): string {
  const header = company
    ? `# ${company.name} (${company.ticker}) - ${report.fiscal_quarter} ${report.fiscal_year}`
    : `# Financial Report - ${report.fiscal_quarter} ${report.fiscal_year}`;

  return `
${header}

**Report Date:** ${report.report_date}

## Financial Metrics
- **Revenue:** ${formatCurrency(report.revenue * 1e6)}
- **Net Income:** ${formatCurrency(report.net_income * 1e6)}
- **EPS:** $${report.eps.toFixed(4)}
- **Gross Margin:** ${formatPercent(report.gross_margin)}
- **Operating Margin:** ${formatPercent(report.operating_margin)}
- **Debt-to-Equity:** ${report.debt_to_equity.toFixed(3)}
- **Free Cash Flow:** ${formatCurrency(report.free_cash_flow * 1e6)}
`.trim();
}

/**
 * Format stock price for display
 */
export function formatStockPrice(price: StockPrice): string {
  const change = price.close - price.open;
  const changePercent = (change / price.open) * 100;
  const changeStr = change >= 0 ? `+${change.toFixed(2)}` : change.toFixed(2);
  const changePercentStr = changePercent >= 0 ? `+${changePercent.toFixed(2)}%` : `${changePercent.toFixed(2)}%`;

  return `**${price.date}** | Open: $${price.open} | High: $${price.high} | Low: $${price.low} | Close: $${price.close} | Change: ${changeStr} (${changePercentStr}) | Volume: ${price.volume.toLocaleString()}`;
}

/**
 * Format analyst rating for display
 */
export function formatAnalystRating(rating: AnalystRating): string {
  const previous = rating.previous_rating
    ? ` (Previous: ${rating.previous_rating})`
    : '';

  return `**${rating.analyst_firm}** | ${rating.rating}${previous} | Target: $${rating.target_price} | Date: ${rating.rating_date}`;
}

/**
 * Create comparison table for companies
 */
export function createComparisonTable(
  companies: Company[],
  reports: Map<string, FinancialReport>,
  metrics: string[]
): string {
  const headers = ['Metric', ...companies.map(c => c.ticker)];
  const rows: string[][] = [];

  // Add company name row
  rows.push(['Company', ...companies.map(c => c.name)]);

  // Add metric rows
  const metricGetters: Record<string, (c: Company, r?: FinancialReport) => string> = {
    market_cap: (c) => formatCurrency(c.market_cap),
    sector: (c) => c.sector,
    industry: (c) => c.industry,
    revenue: (c, r) => r ? formatCurrency(r.revenue * 1e6) : 'N/A',
    net_income: (c, r) => r ? formatCurrency(r.net_income * 1e6) : 'N/A',
    eps: (c, r) => r ? `$${r.eps.toFixed(4)}` : 'N/A',
    gross_margin: (c, r) => r ? formatPercent(r.gross_margin) : 'N/A',
    operating_margin: (c, r) => r ? formatPercent(r.operating_margin) : 'N/A',
    debt_to_equity: (c, r) => r ? r.debt_to_equity.toFixed(3) : 'N/A'
  };

  for (const metric of metrics) {
    const getter = metricGetters[metric.toLowerCase()];
    if (getter) {
      const row = [
        metric.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        ...companies.map(c => getter(c, reports.get(c.id)))
      ];
      rows.push(row);
    }
  }

  // Calculate column widths
  const colWidths = headers.map((_, i) =>
    Math.max(
      headers[i].length,
      ...rows.map(row => (row[i] || '').length)
    )
  );

  // Format table
  const formatRow = (row: string[]) =>
    '| ' +
    row.map((cell, i) => cell.padEnd(colWidths[i])).join(' | ') +
    ' |';

  const separator =
    '|' +
    colWidths.map(w => '-'.repeat(w + 2)).join('|') +
    '|';

  return [formatRow(headers), separator, ...rows.map(formatRow)].join('\n');
}

/**
 * Error response helper
 */
export class McpError extends Error {
  constructor(
    message: string,
    public code: string = 'INTERNAL_ERROR',
    public details?: any
  ) {
    super(message);
    this.name = 'McpError';
  }
}

/**
 * Validate input parameters
 */
export function validateRequired(
  params: Record<string, any>,
  required: string[]
): void {
  for (const field of required) {
    if (params[field] === undefined || params[field] === null || params[field] === '') {
      throw new McpError(
        `Missing required parameter: ${field}`,
        'INVALID_PARAMS',
        { field }
      );
    }
  }
}

/**
 * Sanitize SQL inputs to prevent injection
 */
export function sanitizeInput(input: string): string {
  return input.replace(/[;'"\\]/g, '');
}

/**
 * Calculate simple statistics
 */
export function calculateStats(values: number[]): {
  min: number;
  max: number;
  avg: number;
  median: number;
} {
  if (values.length === 0) {
    return { min: 0, max: 0, avg: 0, median: 0 };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);

  return {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    avg: sum / values.length,
    median: sorted[Math.floor(sorted.length / 2)]
  };
}
