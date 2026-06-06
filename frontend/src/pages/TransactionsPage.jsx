import { useState, useEffect } from 'react';
import api from '../services/api';

const CATEGORY_ICONS = {
  Groceries: '🛒', Dining: '🍽️', Transport: '🚗', Shopping: '🛍️',
  Income: '💵', Rent: '🏠', Entertainment: '🎬', Utilities: '⚡', Default: '💳'
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/my-transactions/');
      setTransactions(res.data.results || res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTransactions(); }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    setUploadResult(null);
    try {
      const res = await api.post('/my-transactions/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadResult({ success: true, message: `✓ Successfully imported ${res.data.imported} transactions.` });
      await fetchTransactions();
    } catch (err) {
      setUploadResult({ success: false, message: err.response?.data?.detail || 'Upload failed.' });
    } finally {
      setUploading(false);
      e.target.value = null;
    }
  };

  const filtered = transactions.filter(t => {
    const matchesSearch = !search || t.description.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || t.transaction_type === filterType;
    return matchesSearch && matchesType;
  });

  const totalDebit = transactions.filter(t => t.transaction_type === 'debit').reduce((s, t) => s + t.amount, 0);
  const totalCredit = transactions.filter(t => t.transaction_type === 'credit').reduce((s, t) => s + t.amount, 0);

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">Import, view, and manage your financial history.</p>
        </div>
        <div>
          <input
            type="file"
            id="csv-upload"
            accept=".csv"
            style={{ display: 'none' }}
            onChange={handleFileUpload}
            disabled={uploading}
          />
          <label htmlFor="csv-upload" className="btn-primary" style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            cursor: uploading ? 'not-allowed' : 'pointer',
            opacity: uploading ? 0.7 : 1,
            padding: '0.65rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.9rem'
          }}>
            <span>📂</span>
            {uploading ? 'Importing...' : 'Import CSV'}
          </label>
        </div>
      </div>

      {/* Upload result banner */}
      {uploadResult && (
        <div className={`alert ${uploadResult.success ? 'alert-success' : 'alert-error'}`}>
          {uploadResult.message}
        </div>
      )}

      {/* Summary mini-cards */}
      {transactions.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          {[
            { label: 'Total Transactions', value: transactions.length, icon: '📋' },
            { label: 'Total Spent', value: `$${totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, icon: '💸', teal: true },
            { label: 'Total Received', value: `$${totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, icon: '💵' },
          ].map(card => (
            <div key={card.label} className="glass-panel" style={{ padding: '1.1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
              <span style={{ fontSize: '1.5rem' }}>{card.icon}</span>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{card.label}</div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: card.teal ? 'var(--accent)' : 'var(--text-primary)', letterSpacing: '-0.02em' }}>{card.value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      {transactions.length > 0 && (
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', alignItems: 'center' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <span style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem', pointerEvents: 'none' }}>🔍</span>
            <input
              type="text"
              className="input-field"
              placeholder="Search transactions..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
          {['all', 'debit', 'credit'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={filterType === type ? 'btn-primary' : 'btn-outline'}
              style={{ fontSize: '0.82rem', padding: '0.6rem 1rem', textTransform: 'capitalize' }}
            >
              {type === 'all' ? 'All' : type === 'debit' ? '💸 Expenses' : '💵 Income'}
            </button>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '2rem 1.5rem' }}>
            {[1,2,3,4,5].map(n => (
              <div key={n} style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
                <div className="skeleton" style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton" style={{ width: '55%', height: 12, marginBottom: 6 }} />
                  <div className="skeleton" style={{ width: '30%', height: 10 }} />
                </div>
                <div className="skeleton" style={{ width: 70, height: 16 }} />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              {transactions.length === 0 ? 'No transactions yet' : 'No results found'}
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: 280 }}>
              {transactions.length === 0 ? 'Click "Import CSV" above to load your bank statement.' : 'Try adjusting your search or filter.'}
            </div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Date</th>
                <th>Category</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((txn, i) => {
                const isCredit = txn.transaction_type === 'credit';
                const icon = CATEGORY_ICONS[txn.category] || CATEGORY_ICONS.Default;
                return (
                  <tr key={txn.id || i}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: 9,
                          background: isCredit ? 'var(--green-50)' : 'var(--teal-50)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '1rem', flexShrink: 0
                        }}>
                          {icon}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{txn.description}</div>
                          {txn.merchant && txn.merchant !== txn.description && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{txn.merchant}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{txn.date}</td>
                    <td>
                      <span className="badge badge-teal">{txn.category}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{
                        fontWeight: 700,
                        color: isCredit ? 'var(--green-600)' : 'var(--text-primary)',
                        fontSize: '0.9rem'
                      }}>
                        {isCredit ? '+' : '−'}${parseFloat(txn.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'right' }}>
          Showing {filtered.length} of {transactions.length} transactions
        </div>
      )}
    </div>
  );
}
