import csv
import random
from datetime import datetime, timedelta

def generate_sample_data():
    categories = [
        "Groceries", "Dining", "Entertainment", "Transport", 
        "Utilities", "Shopping", "Health", "Subscriptions"
    ]
    merchants = {
        "Groceries": ["Whole Foods", "Trader Joe's", "Safeway", "Target"],
        "Dining": ["Starbucks", "Chipotle", "Local Restaurant", "Uber Eats"],
        "Entertainment": ["AMC Theaters", "Ticketmaster", "Steam"],
        "Transport": ["Uber", "Lyft", "Shell", "Chevron", "MTA"],
        "Utilities": ["PG&E", "Comcast", "Water Bill"],
        "Shopping": ["Amazon", "Walmart", "Best Buy", "Apple Store"],
        "Health": ["CVS", "Walgreens", "Doctor's Office"],
        "Subscriptions": ["Netflix", "Spotify", "Gym Membership", "Amazon Prime"]
    }
    
    end_date = datetime.now()
    start_date = end_date - timedelta(days=180) # 6 months
    
    transactions = []
    
    # Add some predictable income
    current_date = start_date
    while current_date <= end_date:
        if current_date.day == 1 or current_date.day == 15:
            transactions.append({
                "date": current_date.strftime("%Y-%m-%d"),
                "description": "Salary Deposit",
                "amount": "2500.00",
                "type": "credit",
                "category": "Income",
                "merchant": "Employer Inc"
            })
        current_date += timedelta(days=1)
        
    # Generate expenses
    for _ in range(200):
        days_ago = random.randint(0, 180)
        txn_date = end_date - timedelta(days=days_ago)
        
        category = random.choice(categories)
        merchant = random.choice(merchants[category])
        
        # Determine amount based on category
        if category == "Groceries":
            amount = round(random.uniform(30.0, 150.0), 2)
        elif category == "Dining":
            amount = round(random.uniform(10.0, 80.0), 2)
        elif category == "Subscriptions":
            amount = round(random.choice([9.99, 14.99, 49.99, 119.99]), 2)
            merchant = random.choice(["Netflix", "Spotify", "Gym Membership", "Amazon Prime"])
            # try to make dates align somewhat for subscriptions (simplified)
            txn_date = txn_date.replace(day=random.choice([1, 15, 20]))
        elif category == "Utilities":
            amount = round(random.uniform(60.0, 200.0), 2)
        else:
            amount = round(random.uniform(15.0, 300.0), 2)
            
        transactions.append({
            "date": txn_date.strftime("%Y-%m-%d"),
            "description": f"Purchase at {merchant}",
            "amount": f"{amount:.2f}",
            "type": "debit",
            "category": category,
            "merchant": merchant
        })
        
    # Sort by date descending
    transactions.sort(key=lambda x: x["date"], reverse=True)
    
    with open("sample_data/transactions.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["date", "description", "amount", "type", "category", "merchant"])
        writer.writeheader()
        writer.writerows(transactions)

if __name__ == "__main__":
    generate_sample_data()
    print("Sample data generated at sample_data/transactions.csv")
