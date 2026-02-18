#!/usr/bin/env python3
"""
Seed script to generate dummy financial data for MCP Financial Server
Requires: pip install supabase faker python-dotenv
"""

import os
import random
from datetime import date, timedelta
from faker import Faker
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

fake = Faker()

# Supabase connection
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_ANON_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


def get_companies():
    """Fetch all companies from database"""
    response = supabase.table("companies").select("id,ticker,name").execute()
    return response.data


def generate_financial_reports(companies):
    """Generate quarterly financial reports for 2022-2024"""
    print("Generating financial reports...")
    reports = []
    
    for company in companies:
        company_id = company["id"]
        ticker = company["ticker"]
        
        # Base revenue varies by company size
        base_revenue = random.uniform(20000, 120000)  # millions
        
        for year in [2022, 2023, 2024]:
            for quarter_num, quarter in enumerate(["Q1", "Q2", "Q3", "Q4"], 1):
                # Add growth trend and seasonality
                growth_factor = 1 + (year - 2022) * 0.08  # 8% annual growth
                seasonal_factor = 1 + (quarter_num - 2.5) * 0.03  # Mild seasonality
                
                revenue = base_revenue * growth_factor * seasonal_factor
                net_margin = random.uniform(0.08, 0.35)
                
                report = {
                    "company_id": company_id,
                    "fiscal_year": year,
                    "fiscal_quarter": quarter,
                    "revenue": round(revenue, 2),
                    "net_income": round(revenue * net_margin, 2),
                    "eps": round(random.uniform(0.5, 8.0), 4),
                    "gross_margin": round(random.uniform(30, 75), 2),
                    "operating_margin": round(random.uniform(10, 45), 2),
                    "debt_to_equity": round(random.uniform(0.1, 2.5), 3),
                    "free_cash_flow": round(revenue * random.uniform(0.05, 0.25), 2),
                    "report_date": f"{year}-{['03-31', '06-30', '09-30', '12-31'][quarter_num-1]}"
                }
                reports.append(report)
    
    # Insert in batches
    batch_size = 50
    for i in range(0, len(reports), batch_size):
        batch = reports[i:i+batch_size]
        supabase.table("financial_reports").insert(batch).execute()
        print(f"Inserted {len(batch)} financial reports")
    
    print(f"Total financial reports created: {len(reports)}")


def generate_stock_prices(companies, days=120):
    """Generate daily stock prices for last 120 days"""
    print("Generating stock prices...")
    prices = []
    
    start_date = date.today() - timedelta(days=days)
    
    for company in companies:
        company_id = company["id"]
        ticker = company["ticker"]
        
        # Base price varies by company
        base_price = random.uniform(50, 500)
        current_price = base_price
        
        for i in range(days):
            current_date = start_date + timedelta(days=i)
            
            # Skip weekends
            if current_date.weekday() >= 5:
                continue
            
            # Random walk with drift
            daily_return = random.gauss(0.001, 0.02)  # 0.1% drift, 2% volatility
            current_price *= (1 + daily_return)
            
            open_price = round(current_price * random.uniform(0.99, 1.01), 2)
            high_price = round(open_price * (1 + abs(random.gauss(0, 0.015))), 2)
            low_price = round(open_price * (1 - abs(random.gauss(0, 0.015))), 2)
            close_price = round(random.uniform(low_price, high_price), 2)
            
            current_price = close_price
            
            price = {
                "company_id": company_id,
                "date": str(current_date),
                "open": open_price,
                "high": high_price,
                "low": low_price,
                "close": close_price,
                "volume": random.randint(5000000, 80000000)
            }
            prices.append(price)
    
    # Insert in batches
    batch_size = 100
    for i in range(0, len(prices), batch_size):
        batch = prices[i:i+batch_size]
        supabase.table("stock_prices").insert(batch).execute()
        print(f"Inserted {len(batch)} stock prices")
    
    print(f"Total stock prices created: {len(prices)}")


def generate_analyst_ratings(companies):
    """Generate analyst ratings for companies"""
    print("Generating analyst ratings...")
    ratings = []
    
    analyst_firms = [
        "Goldman Sachs", "Morgan Stanley", "JP Morgan", "Bank of America",
        "Citigroup", "Wells Fargo", "Credit Suisse", "Barclays",
        "Deutsche Bank", "UBS", "Raymond James", "Piper Sandler",
        "Jefferies", "RBC Capital", "Evercore ISI"
    ]
    
    rating_types = ["Buy", "Hold", "Sell", "Overweight", "Underweight", "Strong Buy"]
    
    for company in companies:
        company_id = company["id"]
        
        # Each company gets 2-4 analyst ratings
        num_ratings = random.randint(2, 4)
        selected_firms = random.sample(analyst_firms, num_ratings)
        
        for firm in selected_firms:
            current_rating = random.choice(rating_types)
            previous_rating = random.choice(rating_types) if random.random() > 0.3 else None
            
            # Target price within reasonable range
            base_target = random.uniform(50, 500)
            
            rating = {
                "company_id": company_id,
                "analyst_firm": firm,
                "rating": current_rating,
                "target_price": round(base_target, 2),
                "previous_rating": previous_rating,
                "rating_date": str(date.today() - timedelta(days=random.randint(0, 60)))
            }
            ratings.append(rating)
    
    # Insert all ratings
    supabase.table("analyst_ratings").insert(ratings).execute()
    print(f"Total analyst ratings created: {len(ratings)}")


def main():
    """Main seed function"""
    print("Starting database seed...")
    print("=" * 50)
    
    # Get companies
    companies = get_companies()
    print(f"Found {len(companies)} companies")
    
    # Generate all data
    generate_financial_reports(companies)
    print("=" * 50)
    
    generate_stock_prices(companies)
    print("=" * 50)
    
    generate_analyst_ratings(companies)
    print("=" * 50)
    
    print("Database seeding complete!")


if __name__ == "__main__":
    main()
