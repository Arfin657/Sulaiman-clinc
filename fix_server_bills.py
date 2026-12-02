import re

with open('server.ts', 'r') as f:
    content = f.read()

# For bills insert/update
content = re.sub(
    r'(totalAmount: String\(totalAmount\),\n\s*)gstAmount: String\(gstAmount \|\| 0\),\n\s*discountAmount: String\(discountAmount \|\| 0\),',
    r'\1',
    content
)

with open('server.ts', 'w') as f:
    f.write(content)
