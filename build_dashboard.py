import json
import os
from datetime import datetime, timedelta
import math

# Sample data structure - will be populated from Airtable
transactions_data = []
products_data = []
customers_data = []

def excel_date_to_datetime(excel_date):
    """Convert Excel serial date to datetime"""
    try:
        if isinstance(excel_date, str):
            excel_date = float(excel_date)
        # Excel epoch starts at 1900-01-01
        base_date = datetime(1899, 12, 30)
        return base_date + timedelta(days=excel_date)
    except:
        return datetime.now()

def process_transactions():
    """Process transaction data and calculate metrics"""
    processed = []
    
    for txn in transactions_data:
        fields = txn.get('fields', {})
        
        # Calculate revenue
        quantity = fields.get('Quantity', 0)
        unit_price = fields.get('UnitPrice', 0)
        revenue = quantity * unit_price
        
        # Parse date
        invoice_date_str = fields.get('InvoiceDate', '')
        try:
            invoice_date = excel_date_to_datetime(invoice_date_str)
        except:
            invoice_date = datetime.now()
        
        processed.append({
            'id': txn.get('id'),
            'invoice_no': fields.get('InvoiceNo', ''),
            'date': invoice_date.strftime('%Y-%m-%d'),
            'year': invoice_date.year,
            'month': invoice_date.month,
            'month_name': invoice_date.strftime('%B'),
            'quarter': f"Q{(invoice_date.month-1)//3 + 1}",
            'day': invoice_date.day,
            'weekday': invoice_date.strftime('%A'),
            'country': fields.get('Country', 'Unknown'),
            'description': fields.get('Description', ''),
            'quantity': quantity,
            'unit_price': unit_price,
            'revenue': revenue,
            'customer_id': fields.get('Customer', [''])[0] if fields.get('Customer') else '',
            'product_id': fields.get('Product', [''])[0] if fields.get('Product') else ''
        })
    
    return processed

def calculate_sales_metrics(transactions):
    """Calculate comprehensive sales metrics"""
    total_revenue = sum(t['revenue'] for t in transactions)
    total_orders = len(set(t['invoice_no'] for t in transactions))
    total_quantity = sum(t['quantity'] for t in transactions)
    avg_order_value = total_revenue / total_orders if total_orders > 0 else 0
    
    # Revenue by period
    revenue_by_month = {}
    revenue_by_quarter = {}
    revenue_by_country = {}
    orders_by_month = {}
    
    for t in transactions:
        month_key = f"{t['year']}-{t['month']:02d}"
        quarter_key = f"{t['year']}-{t['quarter']}"
        
        revenue_by_month[month_key] = revenue_by_month.get(month_key, 0) + t['revenue']
        revenue_by_quarter[quarter_key] = revenue_by_quarter.get(quarter_key, 0) + t['revenue']
        revenue_by_country[t['country']] = revenue_by_country.get(t['country'], 0) + t['revenue']
        orders_by_month[month_key] = orders_by_month.get(month_key, 0) + 1
    
    # Calculate growth rates
    sorted_months = sorted(revenue_by_month.keys())
    growth_rate = 0
    if len(sorted_months) >= 2:
        last_month = revenue_by_month[sorted_months[-1]]
        prev_month = revenue_by_month[sorted_months[-2]]
        growth_rate = ((last_month - prev_month) / prev_month * 100) if prev_month > 0 else 0
    
    return {
        'total_revenue': total_revenue,
        'total_orders': total_orders,
        'total_quantity': total_quantity,
        'avg_order_value': avg_order_value,
        'growth_rate': growth_rate,
        'revenue_by_month': revenue_by_month,
        'revenue_by_quarter': revenue_by_quarter,
        'revenue_by_country': revenue_by_country,
        'orders_by_month': orders_by_month
    }

def calculate_customer_metrics(transactions):
    """Calculate customer analytics"""
    customer_data = {}
    
    for t in transactions:
        cust_id = t['customer_id']
        if not cust_id:
            continue
            
        if cust_id not in customer_data:
            customer_data[cust_id] = {
                'total_revenue': 0,
                'total_orders': set(),
                'total_quantity': 0,
                'first_purchase': t['date'],
                'last_purchase': t['date'],
                'countries': set()
            }
        
        customer_data[cust_id]['total_revenue'] += t['revenue']
        customer_data[cust_id]['total_orders'].add(t['invoice_no'])
        customer_data[cust_id]['total_quantity'] += t['quantity']
        customer_data[cust_id]['countries'].add(t['country'])
        
        if t['date'] < customer_data[cust_id]['first_purchase']:
            customer_data[cust_id]['first_purchase'] = t['date']
        if t['date'] > customer_data[cust_id]['last_purchase']:
            customer_data[cust_id]['last_purchase'] = t['date']
    
    # Convert to list and calculate CLV
    customers = []
    for cust_id, data in customer_data.items():
        order_count = len(data['total_orders'])
        avg_order = data['total_revenue'] / order_count if order_count > 0 else 0
        
        customers.append({
            'customer_id': cust_id,
            'total_revenue': data['total_revenue'],
            'order_count': order_count,
            'avg_order_value': avg_order,
            'total_quantity': data['total_quantity'],
            'first_purchase': data['first_purchase'],
            'last_purchase': data['last_purchase'],
            'countries': list(data['countries'])
        })
    
    # Sort by revenue
    customers.sort(key=lambda x: x['total_revenue'], reverse=True)
    
    return customers

def calculate_product_metrics(transactions):
    """Calculate product performance metrics"""
    product_data = {}
    
    for t in transactions:
        prod_id = t['product_id']
        if not prod_id:
            continue
            
        if prod_id not in product_data:
            product_data[prod_id] = {
                'total_revenue': 0,
                'total_quantity': 0,
                'order_count': set(),
                'description': t['description']
            }
        
        product_data[prod_id]['total_revenue'] += t['revenue']
        product_data[prod_id]['total_quantity'] += t['quantity']
        product_data[prod_id]['order_count'].add(t['invoice_no'])
    
    # Convert to list
    products = []
    for prod_id, data in product_data.items():
        products.append({
            'product_id': prod_id,
            'description': data['description'],
            'total_revenue': data['total_revenue'],
            'total_quantity': data['total_quantity'],
            'order_count': len(data['order_count'])
        })
    
    # Sort by revenue
    products.sort(key=lambda x: x['total_revenue'], reverse=True)
    
    return products

def simple_forecast(historical_data, periods=3):
    """Simple moving average forecast"""
    if len(historical_data) < 3:
        return []
    
    # Calculate moving average
    window = min(3, len(historical_data))
    recent = historical_data[-window:]
    avg = sum(recent) / len(recent)
    
    # Calculate trend
    if len(historical_data) >= 2:
        trend = (historical_data[-1] - historical_data[-2]) / historical_data[-2] if historical_data[-2] != 0 else 0
    else:
        trend = 0
    
    # Generate forecast
    forecasts = []
    for i in range(periods):
        forecast_value = avg * (1 + trend * (i + 1))
        forecasts.append(max(0, forecast_value))
    
    return forecasts

def generate_dashboard_data(transactions):
    """Generate all dashboard data"""
    sales_metrics = calculate_sales_metrics(transactions)
    customer_metrics = calculate_customer_metrics(transactions)
    product_metrics = calculate_product_metrics(transactions)
    
    # Generate forecasts
    sorted_months = sorted(sales_metrics['revenue_by_month'].keys())
    historical_revenue = [sales_metrics['revenue_by_month'][m] for m in sorted_months]
    revenue_forecast = simple_forecast(historical_revenue, periods=3)
    
    # Country metrics
    country_metrics = []
    for country, revenue in sales_metrics['revenue_by_country'].items():
        country_txns = [t for t in transactions if t['country'] == country]
        country_metrics.append({
            'country': country,
            'total_revenue': revenue,
            'order_count': len(set(t['invoice_no'] for t in country_txns)),
            'customer_count': len(set(t['customer_id'] for t in country_txns if t['customer_id']))
        })
    country_metrics.sort(key=lambda x: x['total_revenue'], reverse=True)
    
    return {
        'sales_metrics': sales_metrics,
        'customer_metrics': customer_metrics[:20],  # Top 20
        'product_metrics': product_metrics[:20],  # Top 20
        'country_metrics': country_metrics,
        'revenue_forecast': revenue_forecast,
        'forecast_months': [f"Forecast {i+1}" for i in range(len(revenue_forecast))]
    }

# Export data as JSON
def export_data(transactions):
    dashboard_data = generate_dashboard_data(transactions)
    
    with open('/workspace/dashboard_data.json', 'w') as f:
        json.dump(dashboard_data, f, indent=2)
    
    print("Dashboard data exported successfully!")
    return dashboard_data

# Main execution
if __name__ == "__main__":
    print("Processing dashboard data...")
