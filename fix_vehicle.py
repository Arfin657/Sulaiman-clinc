import re

with open('src/views/StocksView.tsx', 'r') as f:
    content = f.read()

content = re.sub(
    r'(deliveredBy,\n\s*)(vehicleNumber,\n\s*)(invoiceNumber,)',
    r'\1\3',
    content
)

with open('src/views/StocksView.tsx', 'w') as f:
    f.write(content)
