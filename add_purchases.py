import re

with open('server.ts', 'r') as f:
    content = f.read()

# Fix purchases insert (around line 739)
content = re.sub(
    r'(invoiceNumber,\n\s*totalAmount: String\(totalAmount\),\n\s*)(createdBy: createdBy || null\n\s*\}\)\.returning\(\);)',
    r'\1gstAmount: String(gstAmount || 0),\n        discountAmount: String(discountAmount || 0),\n        \2',
    content
)

# Fix purchases update (around line 824)
content = re.sub(
    r'(invoiceNumber,\n\s*totalAmount: String\(totalAmount\),\n\s*)(\}\)\.where\(eq\(purchases\.id, purchaseIdInt\)\)\.returning\(\);)',
    r'\1gstAmount: String(gstAmount || 0),\n        discountAmount: String(discountAmount || 0)\n      \2',
    content
)

with open('server.ts', 'w') as f:
    f.write(content)
