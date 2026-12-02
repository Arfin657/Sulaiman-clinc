const fs = require('fs');
let code = fs.readFileSync('src/views/ReportsView.tsx', 'utf-8');

// Replace getFilteredBillsForActiveTab
code = code.replace(/const getFilteredBillsForActiveTab = useCallback\(\(\) => \{[\s\S]*?return \[\];\n  \}, \[bills, activeTab, weeklyStart, selectedYearMonth, selectedMonth, selectedYear, customStart, customEnd, isCustomSearched\]\);/, `const getFilteredBillsForActiveTab = useCallback(() => {
    const now = new Date();
    let result = [];
    if (activeTab === 'daily') {
      const todayString = format(now, 'yyyy-MM-dd');
      result = bills.filter(b => format(new Date(b.createdAt), 'yyyy-MM-dd') === todayString);
    } else if (activeTab === 'weekly') {
      const startDate = new Date(weeklyStart);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 6);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    } else if (activeTab === 'monthly') {
      const date = new Date(selectedYearMonth, selectedMonth, 1);
      const startDate = startOfMonth(date);
      const endDate = endOfMonth(date);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    } else if (activeTab === 'yearly') {
      const date = new Date(selectedYear, 0, 1);
      const startDate = startOfYear(date);
      const endDate = endOfYear(date);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    } else if (activeTab === 'custom' && isCustomSearched) {
      const startDate = new Date(customStart);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(customEnd);
      endDate.setHours(23, 59, 59, 999);
      result = bills.filter(b => {
        const d = new Date(b.createdAt);
        return d >= startDate && d <= endDate;
      });
    }
    return result.sort((a, b) => {
      const numA = parseInt((a.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      const numB = parseInt((b.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
      return numA - numB;
    });
  }, [bills, activeTab, weeklyStart, selectedYearMonth, selectedMonth, selectedYear, customStart, customEnd, isCustomSearched]);`);

// Replace patientHistory sort
code = code.replace(/\.sort\(\(a, b\) => new Date\(a\.createdAt\)\.getTime\(\) - new Date\(b\.createdAt\)\.getTime\(\)\);/, `.sort((a, b) => {
                    const numA = parseInt((a.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
                    const numB = parseInt((b.billNumber || '').replace(/[^0-9]/g, ''), 10) || 0;
                    return numA - numB;
                  });`);

fs.writeFileSync('src/views/ReportsView.tsx', code);
