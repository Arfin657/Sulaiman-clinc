const fs = require('fs');
let content = fs.readFileSync('src/views/BillingView.tsx', 'utf8');

content = content.replace(/alert\(`Insufficient stock available`\);/g, `setErrorMessage("Insufficient stock available"); setTimeout(() => setErrorMessage(null), 3000);`);
content = content.replace(/alert\("Please specify Patient Name."\);/g, `setErrorMessage("Please specify Patient Name."); setTimeout(() => setErrorMessage(null), 3000);`);
content = content.replace(/alert\("Please select a Payment Method \(Cash or UPI\)."\);/g, `setErrorMessage("Please select a Payment Method (Cash or UPI)."); setTimeout(() => setErrorMessage(null), 3000);`);
content = content.replace(/alert\("Please add at least one medicine item to bill."\);/g, `setErrorMessage("Please add at least one medicine item to bill."); setTimeout(() => setErrorMessage(null), 3000);`);
content = content.replace(/alert\("Please enter a valid quantity for all items."\);/g, `setErrorMessage("Please enter a valid quantity for all items."); setTimeout(() => setErrorMessage(null), 3000);`);
content = content.replace(/alert\("Something went wrong. Please try again."\);/g, `setErrorMessage("Something went wrong. Please try again."); setTimeout(() => setErrorMessage(null), 3000);`);
content = content.replace(/alert\("Bill generated successfully."\);/g, `setErrorMessage("Bill action successful."); setTimeout(() => setErrorMessage(null), 3000);`);
content = content.replace(/alert\(`Insufficient Stock Available`\);/g, `setErrorMessage("Insufficient Stock Available"); setTimeout(() => setErrorMessage(null), 3000);`);

fs.writeFileSync('src/views/BillingView.tsx', content, 'utf8');
