import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from './config.js';

export interface Company {
  id: string;
  ticker: string;
  name: string;
  sector: string;
  industry: string;
  market_cap: number;
  country: string;
  founded_year: number;
  ceo: string;
  employees: number;
  description: string | null;
  created_at: string;
}

export interface FinancialReport {
  id: string;
  company_id: string;
  fiscal_year: number;
  fiscal_quarter: string;
  revenue: number;
  net_income: number;
  eps: number;
  gross_margin: number;
  operating_margin: number;
  debt_to_equity: number;
  free_cash_flow: number;
  report_date: string;
  created_at: string;
}

export interface StockPrice {
  id: string;
  company_id: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  created_at: string;
}

export interface AnalystRating {
  id: string;
  company_id: string;
  analyst_firm: string;
  rating: string;
  target_price: number;
  previous_rating: string | null;
  rating_date: string;
  created_at: string;
}

class DatabaseClient {
  private client: SupabaseClient;

  constructor() {
    if (!config.supabaseUrl || !config.supabaseKey) {
      throw new Error('Missing Supabase configuration. Check your .env file.');
    }

    this.client = createClient(config.supabaseUrl, config.supabaseKey);
  }

  /**
   * Get company by ticker or name (case-insensitive partial match)
   */
  async getCompany(identifier: string): Promise<Company | null> {
    // Try exact ticker match first
    let { data, error } = await this.client
      .from('companies')
      .select('*')
      .ilike('ticker', identifier)
      .single();

    if (!error && data) {
      return data as Company;
    }

    // Try name match
    ({ data, error } = await this.client
      .from('companies')
      .select('*')
      .ilike('name', `%${identifier}%`)
      .limit(1)
      .single());

    if (error) {
      return null;
    }

    return data as Company;
  }

  /**
   * Search companies with filters
   */
  async searchCompanies(filters: {
    sector?: string;
    industry?: string;
    min_market_cap?: number;
    max_market_cap?: number;
    country?: string;
    limit?: number;
  }): Promise<Company[]> {
    let query = this.client.from('companies').select('*');

    if (filters.sector) {
      query = query.ilike('sector', filters.sector);
    }

    if (filters.industry) {
      query = query.ilike('industry', `%${filters.industry}%`);
    }

    if (filters.min_market_cap !== undefined) {
      query = query.gte('market_cap', filters.min_market_cap);
    }

    if (filters.max_market_cap !== undefined) {
      query = query.lte('market_cap', filters.max_market_cap);
    }

    if (filters.country) {
      query = query.ilike('country', filters.country);
    }

    query = query.limit(filters.limit || 50);

    const { data, error } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    return data as Company[];
  }

  /**
   * Get financial reports for a company
   */
  async getFinancialReports(
    companyId: string,
    fiscalYear?: number,
    fiscalQuarter?: string
  ): Promise<FinancialReport[]> {
    let query = this.client
      .from('financial_reports')
      .select('*')
      .eq('company_id', companyId);

    if (fiscalYear) {
      query = query.eq('fiscal_year', fiscalYear);
    }

    if (fiscalQuarter) {
      query = query.eq('fiscal_quarter', fiscalQuarter.toUpperCase());
    }

    query = query.order('fiscal_year', { ascending: false })
      .order('fiscal_quarter', { ascending: false });

    const { data, error } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    return data as FinancialReport[];
  }

  /**
   * Get stock price history
   */
  async getStockPrices(
    companyId: string,
    startDate?: string,
    endDate?: string,
    limit: number = 30
  ): Promise<StockPrice[]> {
    let query = this.client
      .from('stock_prices')
      .select('*')
      .eq('company_id', companyId);

    if (startDate) {
      query = query.gte('date', startDate);
    }

    if (endDate) {
      query = query.lte('date', endDate);
    }

    query = query.order('date', { ascending: false }).limit(limit);

    const { data, error } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    return data as StockPrice[];
  }

  /**
   * Get analyst ratings for a company
   */
  async getAnalystRatings(
    companyId: string,
    firm?: string
  ): Promise<AnalystRating[]> {
    let query = this.client
      .from('analyst_ratings')
      .select('*')
      .eq('company_id', companyId);

    if (firm) {
      query = query.ilike('analyst_firm', `%${firm}%`);
    }

    query = query.order('rating_date', { ascending: false });

    const { data, error } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    return data as AnalystRating[];
  }

  /**
   * Get companies by multiple tickers
   */
  async getCompaniesByTickers(tickers: string[]): Promise<Company[]> {
    const { data, error } = await this.client
      .from('companies')
      .select('*')
      .in('ticker', tickers.map(t => t.toUpperCase()));

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    return data as Company[];
  }

  /**
   * Screen stocks based on financial criteria
   */
  async screenStocks(criteria: {
    min_revenue?: number;
    min_eps?: number;
    min_gross_margin?: number;
    max_debt_to_equity?: number;
    sector?: string;
    limit?: number;
  }): Promise<(Company & { latest_report: FinancialReport })[]> {
    // Get latest reports with company info
    let query = this.client
      .from('financial_reports')
      .select(`
        *,
        companies (*)
      `)
      .order('fiscal_year', { ascending: false })
      .order('fiscal_quarter', { ascending: false });

    if (criteria.min_revenue !== undefined) {
      query = query.gte('revenue', criteria.min_revenue);
    }

    if (criteria.min_eps !== undefined) {
      query = query.gte('eps', criteria.min_eps);
    }

    if (criteria.min_gross_margin !== undefined) {
      query = query.gte('gross_margin', criteria.min_gross_margin);
    }

    if (criteria.max_debt_to_equity !== undefined) {
      query = query.lte('debt_to_equity', criteria.max_debt_to_equity);
    }

    const { data, error } = await query.limit(criteria.limit || 50);

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    // Filter by sector if specified and get unique companies
    const results: any[] = data || [];
    const uniqueCompanies = new Map();

    for (const row of results) {
      const company = row.companies;
      if (criteria.sector && company.sector.toLowerCase() !== criteria.sector.toLowerCase()) {
        continue;
      }

      if (!uniqueCompanies.has(company.id)) {
        uniqueCompanies.set(company.id, {
          ...company,
          latest_report: row
        });
      }
    }

    return Array.from(uniqueCompanies.values()).slice(0, criteria.limit || 50);
  }

  /**
   * Get sector overview statistics
   */
  async getSectorOverview(sector: string): Promise<{
    sector: string;
    company_count: number;
    avg_market_cap: number;
    total_market_cap: number;
    avg_gross_margin: number;
    avg_operating_margin: number;
  }> {
    const { data: companies, error: compError } = await this.client
      .from('companies')
      .select('*')
      .ilike('sector', sector);

    if (compError) {
      throw new Error(`Database query failed: ${compError.message}`);
    }

    if (!companies || companies.length === 0) {
      throw new Error(`No companies found in sector: ${sector}`);
    }

    const companyIds = companies.map((c: any) => c.id);

    // Get latest financial reports for these companies
    const { data: reports, error: repError } = await this.client
      .from('financial_reports')
      .select('*')
      .in('company_id', companyIds)
      .order('fiscal_year', { ascending: false })
      .order('fiscal_quarter', { ascending: false });

    if (repError) {
      throw new Error(`Database query failed: ${repError.message}`);
    }

    // Get unique latest report per company
    const latestReports = new Map();
    (reports || []).forEach((report: any) => {
      if (!latestReports.has(report.company_id)) {
        latestReports.set(report.company_id, report);
      }
    });

    const reportArray = Array.from(latestReports.values());

    const avgGrossMargin = reportArray.reduce((sum: number, r: any) => sum + parseFloat(r.gross_margin), 0) / reportArray.length;
    const avgOperatingMargin = reportArray.reduce((sum: number, r: any) => sum + parseFloat(r.operating_margin), 0) / reportArray.length;
    const avgMarketCap = companies.reduce((sum: number, c: any) => sum + c.market_cap, 0) / companies.length;
    const totalMarketCap = companies.reduce((sum: number, c: any) => sum + c.market_cap, 0);

    return {
      sector,
      company_count: companies.length,
      avg_market_cap: Math.round(avgMarketCap),
      total_market_cap: totalMarketCap,
      avg_gross_margin: Math.round(avgGrossMargin * 100) / 100,
      avg_operating_margin: Math.round(avgOperatingMargin * 100) / 100
    };
  }
}

export const db = new DatabaseClient();
