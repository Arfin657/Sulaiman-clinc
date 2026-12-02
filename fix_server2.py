import re

with open('server.ts', 'r') as f:
    content = f.read()

# For purchases insert
content = re.sub(
    r'(totalAmount: String\(totalAmount\),\n)(\s*)(createdBy: createdBy || null\n\s*\}\).returning\(\);)',
    r'\1\2gstAmount: String(gstAmount || 0),\n\2discountAmount: String(discountAmount || 0),\n\2\3',
    content
)

# For purchases update
content = re.sub(
    r'(totalAmount: String\(totalAmount\)\n)(\s*\}\).where\(eq\(purchases.id, purchaseIdInt\)\).returning\(\);)',
    r'\1\2gstAmount: String(gstAmount || 0),\n\2discountAmount: String(discountAmount || 0)\n\2',
    content
)

with open('server.ts', 'w') as f:
    f.write(content)
