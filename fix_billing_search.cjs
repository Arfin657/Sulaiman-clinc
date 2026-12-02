const fs = require('fs');
let code = fs.readFileSync('src/views/ReportsView.tsx', 'utf-8');

code = code.replace(`    const results = bills.filter(b => {
      if (billingSearchType === 'billNumber') return b.billNumber?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'patientName') return b.patientName?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'mobileNumber') return b.mobileNumber?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'doctorName') return b.doctorName?.toLowerCase().includes(lowerQuery);
      return false;
    });
    setBillingSearchResults(results);`, `    const results = bills.filter(b => {
      if (billingSearchType === 'billNumber') return b.billNumber?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'patientName') return b.patientName?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'mobileNumber') return b.mobileNumber?.toLowerCase().includes(lowerQuery);
      if (billingSearchType === 'doctorName') return b.doctorName?.toLowerCase().includes(lowerQuery);
      return false;
    }).sort((a, b) => {
      const numA = parseInt((a.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      const numB = parseInt((b.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      return numA - numB;
    });
    setBillingSearchResults(results);`);

fs.writeFileSync('src/views/ReportsView.tsx', code);
