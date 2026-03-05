import json
from datetime import datetime, timedelta
import random

# Simulated comprehensive transaction data based on Airtable structure
def generate_comprehensive_data():
    """Generate comprehensive e-commerce data for dashboard"""
    
    countries = ['United Kingdom', 'France', 'Germany', 'Switzerland', 'Belgium', 'Australia', 'EIRE', 'Netherlands', 'Spain', 'Italy']
    products = [
        {'id': 'P001', 'name': 'CHILDRENS CUTLERY DOLLY GIRL', 'category': 'Kitchenware', 'price': 4.15},
        {'id': 'P002', 'name': 'DOLLY GIRL LUNCH BOX', 'category': 'Accessories', 'price': 1.95},
        {'id': 'P003', 'name': 'ALARM CLOCK BAKELIKE RED', 'category': 'Home Decor', 'price': 3.75},
        {'id': 'P004', 'name': 'SET/10 PINK POLKADOT PARTY CANDLES', 'category': 'Party Supplies', 'price': 1.25},
        {'id': 'P005', 'name': 'ROUND SNACK BOXES SET OF 4 WOODLAND', 'category': 'Kitchenware', 'price': 2.95},
        {'id': 'P006', 'name': 'VINTAGE HEADS AND TAILS CARD GAME', 'category': 'Games', 'price': 1.25},
        {'id': 'P007', 'name': 'JUMBO BAG PAISLEY PARK', 'category': 'Accessories', 'price': 2.08},
        {'id': 'P008', 'name': 'HAND WARMER UNION JACK', 'category': 'Accessories', 'price': 1.85},
        {'id': 'P009', 'name': 'FAIRY TALE COTTAGE NIGHTLIGHT', 'category': 'Home Decor', 'price': 1.95},
        {'id': 'P010', 'name': 'LARGE CAKE STAND HANGING STRAWBERRY', 'category': 'Kitchenware', 'price': 2.95},
        {'id': 'P011', 'name': 'MULTI COLOUR SILVER T-LIGHT HOLDER', 'category': 'Home Decor', 'price': 0.85},
        {'id': 'P012', 'name': 'OFFICE MUG WARMER', 'category': 'Office Supplies', 'price': 4.95},
        {'id': 'P013', 'name': 'SPACEBOY LUNCH BOX', 'category': 'Accessories', 'price': 1.95},
        {'id': 'P014', 'name': 'GREY HEART HOT WATER BOTTLE', 'category': 'Home Decor', 'price': 4.25},
        {'id': 'P015', 'name': 'DOORMAT RED RETROSPOT', 'category': 'Home Decor', 'price': 7.08},
    ]
    
    customers = [f'CUST{str(i).zfill(4)}' for i in range(1, 51)]
    
    transactions = []
    invoice_counter = 580000
    
    # Generate 18 months of data
    start_date = datetime(2024, 7, 1)
    end_date = datetime(2026, 1, 31)
    
    current_date = start_date
    while current_date <= end_date:
        # Generate 5-15 transactions per day
        daily_txns = random.randint(5, 15)
        
        for _ in range(daily_txns):
            invoice_counter += 1
            customer = random.choice(customers)
            country = random.choice(countries)
            
            # 1-5 items per order
            items_count = random.randint(1, 5)
            
            for _ in range(items_count):
                product = random.choice(products)
                quantity = random.randint(1, 50)
                
                # Add some seasonality
                month_factor = 1.0
                if current_date.month in [11, 12]:  # Holiday season
                    month_factor = 1.5
                elif current_date.month in [1, 2]:  # Post-holiday slump
                    month_factor = 0.7
                
                adjusted_quantity = int(quantity * month_factor)
                
                transactions.append({
                    'invoice_no': f'INV{invoice_counter}',
                    'date': current_date.strftime('%Y-%m-%d'),
                    'customer_id': customer,
                    'country': country,
                    'product_id': product['id'],
                    'product_name': product['name'],
                    'category': product['category'],
                    'quantity': adjusted_quantity,
                    'unit_price': product['price'],
                    'revenue': adjusted_quantity * product['price']
                })
        
        current_date += timedelta(days=1)
    
    return transactions

# Generate and save data
print("Generating comprehensive e-commerce data...")
transactions = generate_comprehensive_data()

with open('/workspace/ecommerce_data.json', 'w') as f:
    json.dump(transactions, f, indent=2)

print(f"Generated {len(transactions)} transactions")
print(f"Date range: {transactions[0]['date']} to {transactions[-1]['date']}")
print(f"Total revenue: ${sum(t['revenue'] for t in transactions):,.2f}")
