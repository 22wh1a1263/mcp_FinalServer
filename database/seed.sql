-- MCP Financial Server Database Schema
-- Drop existing tables if they exist
DROP TABLE IF EXISTS analyst_ratings CASCADE;
DROP TABLE IF EXISTS stock_prices CASCADE;
DROP TABLE IF EXISTS financial_reports CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- Create companies table
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticker VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    sector VARCHAR(100) NOT NULL,
    industry VARCHAR(100) NOT NULL,
    market_cap BIGINT NOT NULL,
    country VARCHAR(50) NOT NULL,
    founded_year INT NOT NULL,
    ceo VARCHAR(255) NOT NULL,
    employees INT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create financial_reports table
CREATE TABLE financial_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    fiscal_year INT NOT NULL,
    fiscal_quarter VARCHAR(5) NOT NULL,
    revenue NUMERIC(15,2) NOT NULL,
    net_income NUMERIC(15,2) NOT NULL,
    eps NUMERIC(8,4) NOT NULL,
    gross_margin NUMERIC(5,2) NOT NULL,
    operating_margin NUMERIC(5,2) NOT NULL,
    debt_to_equity NUMERIC(6,3) NOT NULL,
    free_cash_flow NUMERIC(15,2) NOT NULL,
    report_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_report UNIQUE(company_id, fiscal_year, fiscal_quarter)
);

-- Create stock_prices table
CREATE TABLE stock_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    open NUMERIC(10,2) NOT NULL,
    high NUMERIC(10,2) NOT NULL,
    low NUMERIC(10,2) NOT NULL,
    close NUMERIC(10,2) NOT NULL,
    volume BIGINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_price UNIQUE(company_id, date)
);

-- Create analyst_ratings table
CREATE TABLE analyst_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    analyst_firm VARCHAR(255) NOT NULL,
    rating VARCHAR(20) NOT NULL CHECK (rating IN ('Buy', 'Hold', 'Sell', 'Overweight', 'Underweight', 'Strong Buy', 'Strong Sell')),
    target_price NUMERIC(10,2) NOT NULL,
    previous_rating VARCHAR(20),
    rating_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_companies_ticker ON companies(ticker);
CREATE INDEX idx_companies_sector ON companies(sector);
CREATE INDEX idx_companies_industry ON companies(industry);
CREATE INDEX idx_companies_market_cap ON companies(market_cap);

CREATE INDEX idx_financial_reports_company ON financial_reports(company_id);
CREATE INDEX idx_financial_reports_year_quarter ON financial_reports(fiscal_year, fiscal_quarter);

CREATE INDEX idx_stock_prices_company ON stock_prices(company_id);
CREATE INDEX idx_stock_prices_date ON stock_prices(date);

CREATE INDEX idx_analyst_ratings_company ON analyst_ratings(company_id);
CREATE INDEX idx_analyst_ratings_date ON analyst_ratings(rating_date);

-- Insert dummy companies data (25 companies)
INSERT INTO companies (ticker, name, sector, industry, market_cap, country, founded_year, ceo, employees, description) VALUES
('AAPL', 'Apple Inc.', 'Technology', 'Consumer Electronics', 3200000000000, 'US', 1976, 'Tim Cook', 164000, 'Designs, manufactures and markets smartphones, personal computers, tablets, wearables and accessories.'),
('MSFT', 'Microsoft Corporation', 'Technology', 'Software', 3100000000000, 'US', 1975, 'Satya Nadella', 228000, 'Develops, licenses, and supports software, services, devices, and solutions worldwide.'),
('GOOGL', 'Alphabet Inc.', 'Technology', 'Internet Services', 2100000000000, 'US', 1998, 'Sundar Pichai', 182000, 'Provides various products and platforms globally through Google Services and Google Cloud.'),
('AMZN', 'Amazon.com Inc.', 'Consumer Cyclical', 'Internet Retail', 1900000000000, 'US', 1994, 'Andy Jassy', 1540000, 'Engages in e-commerce, cloud computing, digital streaming, and artificial intelligence.'),
('NVDA', 'NVIDIA Corporation', 'Technology', 'Semiconductors', 2800000000000, 'US', 1993, 'Jensen Huang', 29600, 'Designs and manufactures computer graphics processors, chipsets, and related multimedia software.'),
('TSLA', 'Tesla Inc.', 'Consumer Cyclical', 'Auto Manufacturers', 890000000000, 'US', 2003, 'Elon Musk', 127855, 'Designs, develops, manufactures, leases, and sells electric vehicles and energy generation and storage systems.'),
('META', 'Meta Platforms Inc.', 'Communication Services', 'Internet Content', 1300000000000, 'US', 2004, 'Mark Zuckerberg', 86482, 'Builds technologies that help people connect, find communities, and grow businesses through social media.'),
('BRK.B', 'Berkshire Hathaway Inc.', 'Financial Services', 'Insurance', 950000000000, 'US', 1839, 'Warren Buffett', 383000, 'Diversified holding company with subsidiaries in insurance, freight rail transportation, utilities and energy.'),
('JPM', 'JPMorgan Chase & Co.', 'Financial Services', 'Banks', 610000000000, 'US', 1799, 'Jamie Dimon', 293723, 'Financial holding company that provides various financial services worldwide.'),
('JNJ', 'Johnson & Johnson', 'Healthcare', 'Drug Manufacturers', 440000000000, 'US', 1886, 'Joaquin Duato', 152700, 'Researches, develops, manufactures, and sells various products in the healthcare field worldwide.'),
('V', 'Visa Inc.', 'Financial Services', 'Credit Services', 580000000000, 'US', 1958, 'Ryan McInerney', 29900, 'Operates retail electronic payments network worldwide facilitating digital payments.'),
('WMT', 'Walmart Inc.', 'Consumer Defensive', 'Discount Stores', 530000000000, 'US', 1962, 'Doug McMillon', 2100000, 'Engages in retail and wholesale operations in various formats worldwide.'),
('PG', 'Procter & Gamble Co.', 'Consumer Defensive', 'Household Products', 420000000000, 'US', 1837, 'Jon Moeller', 107000, 'Provides branded consumer packaged goods worldwide.'),
('UNH', 'UnitedHealth Group Inc.', 'Healthcare', 'Healthcare Plans', 520000000000, 'US', 1977, 'Andrew Witty', 440000, 'Operates as a diversified healthcare company worldwide.'),
('HD', 'Home Depot Inc.', 'Consumer Cyclical', 'Home Improvement', 390000000000, 'US', 1978, 'Ted Decker', 475000, 'Operates as a home improvement retailer.'),
('MA', 'Mastercard Inc.', 'Financial Services', 'Credit Services', 450000000000, 'US', 1966, 'Michael Miebach', 33400, 'Provides payment processing and payment intelligence solutions worldwide.'),
('PFE', 'Pfizer Inc.', 'Healthcare', 'Drug Manufacturers', 180000000000, 'US', 1849, 'Albert Bourla', 83000, 'Discovers, develops, manufactures, markets, and sells biopharmaceutical products worldwide.'),
('ORCL', 'Oracle Corporation', 'Technology', 'Software', 380000000000, 'US', 1977, 'Safra Catz', 164000, 'Provides products and services that address enterprise information technology environments.'),
('DIS', 'Walt Disney Co.', 'Communication Services', 'Entertainment', 220000000000, 'US', 1923, 'Bob Iger', 223000, 'Operates as an entertainment company worldwide through media networks, parks, and consumer products.'),
('CSCO', 'Cisco Systems Inc.', 'Technology', 'Communication Equipment', 240000000000, 'US', 1984, 'Chuck Robbins', 84900, 'Designs, manufactures, and sells Internet Protocol based networking and other products.'),
('NFLX', 'Netflix Inc.', 'Communication Services', 'Entertainment', 310000000000, 'US', 1997, 'Reed Hastings', 13000, 'Provides entertainment services with streaming content worldwide.'),
('INTC', 'Intel Corporation', 'Technology', 'Semiconductors', 150000000000, 'US', 1968, 'Pat Gelsinger', 121100, 'Designs, manufactures, and sells computer products and technologies worldwide.'),
('AMD', 'Advanced Micro Devices Inc.', 'Technology', 'Semiconductors', 280000000000, 'US', 1969, 'Lisa Su', 26000, 'Operates as a semiconductor company worldwide offering processors and graphics technologies.'),
('ADBE', 'Adobe Inc.', 'Technology', 'Software', 270000000000, 'US', 1982, 'Shantanu Narayen', 29239, 'Operates as a diversified software company worldwide providing creative and digital marketing solutions.'),
('CRM', 'Salesforce Inc.', 'Technology', 'Software', 310000000000, 'US', 1999, 'Marc Benioff', 79390, 'Provides customer relationship management technology that brings companies and customers together.');

-- Note: Add financial_reports, stock_prices, and analyst_ratings data via application seed script
-- This SQL creates the schema and base company data
