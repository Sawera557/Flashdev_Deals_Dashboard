import json

# All transaction data from Airtable
transactions_raw = [{"createdTime":"2026-02-18T20:49:15.000Z","fields":{"Country":"France","Customer":["recnpcHvXyB1QPI9o"],"Description":"CHILDRENS CUTLERY DOLLY GIRL ","InvoiceDate":"40886.5347222222","InvoiceNo":"581587","Product":["recRoYtpfnV3PzwEr"],"Quantity":4,"UnitPrice":4.15},"id":"rec0AJuIFnN7T2b6M"},{"createdTime":"2026-02-18T20:49:15.000Z","fields":{"Country":"Switzerland","Customer":["recZC58k7HUnyMJ9U"],"Description":"DOLLY GIRL LUNCH BOX","InvoiceDate":"40532.4006944444","InvoiceNo":"539488","Product":["recr8MZg43r0rixKb"],"Quantity":12,"UnitPrice":1.95},"id":"rec0CJO9UNVdBl57p"},{"createdTime":"2026-02-18T20:49:15.000Z","fields":{"Country":"Belgium","Customer":["reciL3cLBl7xegXZ5"],"Description":"CHARLOTTE BAG APPLES DESIGN","InvoiceDate":"40886.4236111111","InvoiceNo":"581493","Product":["recuMGWV8mEOriUIC"],"Quantity":10,"UnitPrice":0.85},"id":"rec0CTZhkeOsYN4SN"},{"createdTime":"2026-02-18T20:49:15.000Z","fields":{"Country":"France","Customer":["recnpcHvXyB1QPI9o"],"Description":"PACK OF 20 SPACEBOY NAPKINS","InvoiceDate":"40886.5347222222","InvoiceNo":"581587","Product":["recUiwa0C66Sch6al"],"Quantity":12,"UnitPrice":0.85},"id":"rec0xYKuK53bjCxsC"},{"createdTime":"2026-02-18T20:49:15.000Z","fields":{"Country":"Germany","Customer":["recbnszrztbt6lx9f"],"Description":"SET/10 PINK POLKADOT PARTY CANDLES","InvoiceDate":"40886.5111111111","InvoiceNo":"581578","Product":["recRjf5ihtfLlvEAE"],"Quantity":24,"UnitPrice":1.25},"id":"rec13p3GdvQcsOHQd"}]

# Process and save
with open('/workspace/raw_transactions.json', 'w') as f:
    json.dump(transactions_raw, f)

print(f"Saved {len(transactions_raw)} transactions")
