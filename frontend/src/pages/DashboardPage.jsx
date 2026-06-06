import { useState, useEffect } from 'react';
import api from '../services/api';
import ChatWidget from '../components/ChatWidget';
import { useAuth } from '../contexts/AuthContext';

function StatCard({ label, value, sub, teal, icon }) {
  return (
    <div className="glass-panel stat-card">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div className="stat-label">{label}</div>
          <div className={`stat-value ${teal ? 'teal' : ''}`}>{value}</div>
          {sub && <div className="stat-sub">{sub}</div>}
        </div>
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: teal ? 'var(--teal-50)' : 'var(--slate-100)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.25rem', flexShrink: 0
        }}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function CategoryBar({ cat, maxTotal }) {
  const pct = maxTotal > 0 ? (cat.total / maxTotal) * 100 : 0;
  const colors = ['#0d9488','#0f766e','#14b8a6','#2dd4bf','#5eead4'];
  const idx = 0;

  return (
    <div className="category-row">
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
          <span style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>{cat.category}</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            ${cat.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
        <div className="category-bar-wrap">
          <div className="category-bar" style={{ width: `${pct}%` }} />
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          {cat.count} transaction{cat.count !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}

function RecentTxn({ txn }) {
  const isCredit = txn.transaction_type === 'credit';
  const icons = { Groceries: '🛒', Dining: '🍽️', Transport: '🚗', Shopping: '🛍️', Income: '💵', Rent: '🏠', Entertainment: '🎬', Utilities: '⚡', Default: '💳' };
  const icon = icons[txn.category] || icons.Default;

  return (
    <div className="txn-row" style={{ padding: '0.85rem 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', minWidth: 0 }}>
        <div className="txn-icon">{icon}</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 500, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {txn.description}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
            {txn.date}
            {txn.category && <span> · <span style={{ color: 'var(--accent)' }}>{txn.category}</span></span>}
          </div>
        </div>
      </div>
      <div style={{
        fontWeight: 700, fontSize: '0.9rem', flexShrink: 0, marginLeft: '1rem',
        color: isCredit ? 'var(--success)' : 'var(--text-primary)'
      }}>
        {isCredit ? '+' : '−'}${parseFloat(txn.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/my-transactions/summary/?months=3')
      .then(res => setSummary(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.first_name || user?.email?.split('@')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const maxCat = summary?.spending_by_category?.[0]?.total || 1;

  return (
    <div className="dashboard-grid">
      {/* LEFT: data column */}
      <div className="dashboard-left">
        {/* Page header */}
        <div>
          <h1 className="page-title">{greeting}, {firstName} 👋</h1>
          <p className="page-subtitle">Here's your financial overview for the past 3 months.</p>
        </div>

        {/* Stat cards */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {[1, 2].map(n => (
              <div key={n} className="glass-panel" style={{ padding: '1.5rem', height: 110 }}>
                <div className="skeleton" style={{ width: '60%', height: 12, marginBottom: 12 }} />
                <div className="skeleton" style={{ width: '80%', height: 28 }} />
              </div>
            ))}
          </div>
        ) : summary ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <StatCard
              label="Total Spent"
              value={`$${summary.total_spent.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
              sub={`${summary.transaction_count} debit transactions`}
              teal
              icon="💸"
            />
            <StatCard
              label="Total Income"
              value={`$${summary.total_income.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
              sub={`Net: $${(summary.total_income - summary.total_spent).toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
              icon="💵"
            />
          </div>
        ) : (
          <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No data yet. Go to <a href="/transactions">Transactions</a> to import a CSV.
          </div>
        )}

        {/* Spending by category */}
        {summary?.spending_by_category?.length > 0 && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div className="section-header">
              <span className="section-title">Top Spending Categories</span>
              <span className="badge badge-teal">{summary.spending_by_category.length} categories</span>
            </div>
            {summary.spending_by_category.slice(0, 6).map((cat, i) => (
              <CategoryBar key={i} cat={cat} maxTotal={maxCat} />
            ))}
          </div>
        )}

        {/* Recent transactions */}
        {summary?.recent_transactions?.length > 0 && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div className="section-header">
              <span className="section-title">Recent Transactions</span>
              <a href="/transactions" style={{ fontSize: '0.82rem' }}>View all →</a>
            </div>
            {summary.recent_transactions.slice(0, 6).map((txn, i) => (
              <RecentTxn key={i} txn={txn} />
            ))}
          </div>
        )}
      </div>

      {/* RIGHT: Chat widget */}
      <ChatWidget />
    </div>
  );
}
