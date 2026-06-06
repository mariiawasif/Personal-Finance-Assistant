import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
});

// Storage Key
const STORAGE_KEY = 'revonix_transactions';

// Default seeded transactions
const defaultTransactions = [
  { id: 't1', date: '2026-06-05', description: 'Whole Foods Market', amount: 124.50, transaction_type: 'debit', category: 'Groceries', merchant: 'Whole Foods' },
  { id: 't2', date: '2026-06-05', description: 'Netflix Subscription', amount: 15.49, transaction_type: 'debit', category: 'Entertainment', merchant: 'Netflix' },
  { id: 't3', date: '2026-06-04', description: 'Uber Trip', amount: 24.50, transaction_type: 'debit', category: 'Transport', merchant: 'Uber' },
  { id: 't4', date: '2026-06-04', description: 'Starbucks Coffee', amount: 6.75, transaction_type: 'debit', category: 'Dining', merchant: 'Starbucks' },
  { id: 't5', date: '2026-06-03', description: 'Gas Station Chevron', amount: 45.00, transaction_type: 'debit', category: 'Transport', merchant: 'Chevron' },
  { id: 't6', date: '2026-06-01', description: 'Landlord Rent Payment', amount: 1500.00, transaction_type: 'debit', category: 'Rent', merchant: 'Landlord' },
  { id: 't7', date: '2026-06-01', description: 'Bi-Weekly Paycheck', amount: 2500.00, transaction_type: 'credit', category: 'Income', merchant: 'Employer Inc' },
  { id: 't8', date: '2026-05-28', description: 'Amazon Purchase', amount: 89.99, transaction_type: 'debit', category: 'Shopping', merchant: 'Amazon' },
  { id: 't9', date: '2026-05-25', description: 'Sushi Dinner Restaurant', amount: 72.00, transaction_type: 'debit', category: 'Dining', merchant: 'Sushi Place' },
  { id: 't10', date: '2026-05-15', description: 'Bi-Weekly Paycheck', amount: 2500.00, transaction_type: 'credit', category: 'Income', merchant: 'Employer Inc' }
];

// Helper to get transactions
const getStoredTransactions = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse stored transactions', e);
    }
  }
  // If not set, initialize with defaults
  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultTransactions));
  return defaultTransactions;
};

// Helper to save transactions
const saveTransactions = (txns) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(txns));
};

// Helper to parse CSV content
const parseCSV = (text) => {
  const lines = text.split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, '').replace(/\s+/g, '_'));
  
  const dateIdx = headers.indexOf('date');
  const descIdx = headers.indexOf('description') !== -1 ? headers.indexOf('description') : headers.indexOf('desc');
  const amountIdx = headers.indexOf('amount');
  const typeIdx = headers.indexOf('transaction_type') !== -1 ? headers.indexOf('transaction_type') : headers.indexOf('type');
  const catIdx = headers.indexOf('category');
  const merchantIdx = headers.indexOf('merchant');

  const transactions = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Parse commas while respecting double quotes
    const cells = [];
    let cell = '';
    let inQuotes = false;
    for (let c = 0; c < line.length; c++) {
      const char = line[c];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        cells.push(cell.trim());
        cell = '';
      } else {
        cell += char;
      }
    }
    cells.push(cell.trim());
    
    const dateVal = (dateIdx !== -1 && cells[dateIdx]) ? cells[dateIdx] : '';
    const descVal = (descIdx !== -1 && cells[descIdx]) ? cells[descIdx] : '';
    const amountVal = (amountIdx !== -1 && cells[amountIdx]) ? parseFloat(cells[amountIdx].replace(/[$,]/g, '')) : 0;
    const rawType = (typeIdx !== -1 && cells[typeIdx]) ? cells[typeIdx].toLowerCase() : 'debit';
    const txType = ['credit', 'income', 'deposit'].includes(rawType) ? 'credit' : 'debit';
    const catVal = (catIdx !== -1 && cells[catIdx]) ? cells[catIdx] : 'Uncategorized';
    const merchantVal = (merchantIdx !== -1 && cells[merchantIdx]) ? cells[merchantIdx] : '';

    if (dateVal && descVal && !isNaN(amountVal)) {
      transactions.push({
        id: `mock-txn-${i}-${Date.now()}`,
        date: dateVal,
        description: descVal || merchantVal || `Transaction on ${dateVal}`,
        amount: Math.abs(amountVal),
        transaction_type: txType,
        category: catVal || 'Uncategorized',
        merchant: merchantVal
      });
    }
  }
  return transactions;
};

// Calculate summary from transactions list
const getSummary = (transactions) => {
  const debitTxns = transactions.filter(t => t.transaction_type === 'debit');
  const creditTxns = transactions.filter(t => t.transaction_type === 'credit');

  const total_spent = debitTxns.reduce((acc, t) => acc + t.amount, 0);
  const total_income = creditTxns.reduce((acc, t) => acc + t.amount, 0);

  // Group by category
  const catMap = {};
  debitTxns.forEach(t => {
    const cat = t.category || 'Uncategorized';
    if (!catMap[cat]) {
      catMap[cat] = { category: cat, count: 0, total: 0 };
    }
    catMap[cat].count += 1;
    catMap[cat].total += t.amount;
  });
  const spending_by_category = Object.values(catMap).sort((a, b) => b.total - a.total);

  // Group by month
  const monthMap = {};
  debitTxns.forEach(t => {
    const month = t.date.substring(0, 7); // YYYY-MM
    if (!monthMap[month]) {
      monthMap[month] = { month, count: 0, total: 0 };
    }
    monthMap[month].count += 1;
    monthMap[month].total += t.amount;
  });
  const spending_by_month = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));

  // Top merchants
  const merchMap = {};
  debitTxns.forEach(t => {
    if (t.merchant) {
      if (!merchMap[t.merchant]) {
        merchMap[t.merchant] = { merchant: t.merchant, count: 0, total: 0 };
      }
      merchMap[t.merchant].count += 1;
      merchMap[t.merchant].total += t.amount;
    }
  });
  const top_merchants = Object.values(merchMap).sort((a, b) => b.total - a.total).slice(0, 10);

  // Sort transactions by date descending for recent
  const recent_transactions = [...transactions].sort((a, b) => b.date.localeCompare(a.date));

  return {
    period: transactions.length > 0 ? `${recent_transactions[recent_transactions.length - 1].date} to ${recent_transactions[0].date}` : 'No data',
    total_spent,
    total_income,
    spending_by_category,
    spending_by_month,
    top_merchants,
    recent_transactions,
    transaction_count: debitTxns.length
  };
};

// Simple chat widget NLP matching
const answerChatQuery = (message, transactions) => {
  const msg = message.toLowerCase();
  const summary = getSummary(transactions);
  
  if (transactions.length === 0) {
    return "You don't have any transactions imported yet! Please click on the **Transactions** page, import the `sample_data/transactions.csv` file, and I will be able to analyze your spending.";
  }
  
  // Specific category query
  const categories = [...new Set(transactions.map(t => t.category.toLowerCase()))];
  let matchedCat = null;
  for (const cat of categories) {
    if (msg.includes(cat)) {
      matchedCat = cat;
      break;
    }
  }
  
  if (matchedCat) {
    const catData = summary.spending_by_category.find(c => c.category.toLowerCase() === matchedCat);
    if (catData) {
      const catTxns = transactions.filter(t => t.category.toLowerCase() === matchedCat);
      return `You have spent a total of **$${catData.total.toLocaleString(undefined, {minimumFractionDigits: 2})}** on **${catData.category}** across **${catData.count}** transaction(s).\n\nHere are the top/recent items:\n` +
        catTxns.slice(0, 5)
          .map(t => `- **${t.date}**: ${t.description} ($${t.amount.toFixed(2)})`).join('\n');
    } else {
      return `You haven't spent anything in the **${matchedCat}** category.`;
    }
  }
  
  // Spending overview / summary queries
  if (msg.includes('how much') || msg.includes('spending') || msg.includes('spent') || msg.includes('total') || msg.includes('summary')) {
    let response = `Here is a summary of your financial activity based on the current data:\n\n`;
    response += `- **Total Spent**: $${summary.total_spent.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
    response += `- **Total Income**: $${summary.total_income.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
    response += `- **Net Cash Flow**: $${(summary.total_income - summary.total_spent).toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
    response += `- **Total Transactions**: ${transactions.length} (${summary.transaction_count} debits, ${transactions.length - summary.transaction_count} credits)\n\n`;
    
    if (summary.spending_by_category.length > 0) {
      response += `### Top Spending Categories:\n`;
      summary.spending_by_category.slice(0, 5).forEach(c => {
        response += `- **${c.category}**: $${c.total.toLocaleString(undefined, {minimumFractionDigits: 2})} (${c.count} txns)\n`;
      });
    }
    return response;
  }
  
  // List recent transactions
  if (msg.includes('recent') || msg.includes('latest') || msg.includes('transactions') || msg.includes('list')) {
    let response = `Here are your 5 most recent transactions:\n\n`;
    summary.recent_transactions.slice(0, 5).forEach(t => {
      const sign = t.transaction_type === 'credit' ? '+' : '-';
      response += `- **${t.date}**: ${t.description} (${t.category}) **${sign}$${t.amount.toFixed(2)}**\n`;
    });
    return response;
  }

  // Default response
  return `I analyzed your **${transactions.length}** transactions (ranging from ${summary.period}).\n\n` +
    `- Total Spending: **$${summary.total_spent.toLocaleString(undefined, {minimumFractionDigits: 2})}**\n` +
    `- Total Income: **$${summary.total_income.toLocaleString(undefined, {minimumFractionDigits: 2})}**\n\n` +
    `Ask me things like:\n` +
    `- *"How much did I spend on Groceries?"*\n` +
    `- *"List my recent transactions"*\n` +
    `- *"Give me a spending summary"*`;
};

// Mock User database
const mockUser = {
  id: 1,
  email: 'test@example.com',
  first_name: 'Test',
  last_name: 'User'
};

// Request interceptor to add token and inject MOCK responses
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // MOCK API RESPONSES FOR OFFLINE MODE
  config.adapter = async (config) => {
    return new Promise((resolve) => {
      setTimeout(async () => {
        let data = {};
        const transactions = getStoredTransactions();
        
        if (config.url.includes('/auth/register/') || config.url.includes('/auth/token/')) {
          data = { access: 'mock-access-token', refresh: 'mock-refresh-token', tokens: { access: 'mock', refresh: 'mock' }, user: mockUser };
        } else if (config.url.includes('/auth/my-profile/')) {
          data = mockUser;
        } else if (config.url.includes('/my-transactions/summary/')) {
          data = getSummary(transactions);
        } else if (config.url.includes('/my-assistant/chat/')) {
          const body = JSON.parse(config.data || '{}');
          const responseText = answerChatQuery(body.message || '', transactions);
          data = { response: responseText };
        } else if (config.url.includes('/my-transactions/upload/')) {
          try {
            const file = config.data.get('file');
            if (file) {
              const text = await file.text();
              const parsed = parseCSV(text);
              if (parsed.length > 0) {
                saveTransactions(parsed);
                data = { imported: parsed.length };
              } else {
                data = { imported: 0, detail: 'No valid transactions found in CSV.' };
              }
            } else {
              data = { imported: 0, detail: 'No file found.' };
            }
          } catch (err) {
            console.error(err);
            data = { imported: 0, detail: 'Failed to parse CSV: ' + err.message };
          }
        } else if (config.url.includes('/my-transactions/')) {
          data = { results: transactions };
        } else {
          data = { results: [] };
        }

        resolve({
          data,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          request: {}
        });
      }, 500); // 500ms delay to simulate network latency
    });
  };
  
  return config;
});

export default api;
