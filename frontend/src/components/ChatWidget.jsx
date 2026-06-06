import { useState, useRef, useEffect } from 'react';
import api from '../services/api';
import ReactMarkdown from 'react-markdown';

const SUGGESTIONS = [
  'How much did I spend on Groceries?',
  'Give me a spending summary',
  'List my recent transactions',
  'What are my top spending categories?',
];

export default function ChatWidget() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "👋 Hi! I'm your **Revonix AI** assistant.\n\nAsk me anything about your finances:\n- *\"How much did I spend on Dining?\"*\n- *\"Give me a spending summary\"*\n- *\"List my recent transactions\"*" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setLoading(true);
    try {
      const res = await api.post('/my-assistant/chat/', { message: msg, history: messages });
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.response }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); sendMessage(); };

  return (
    <div className="chat-widget">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-avatar">🤖</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Finance Assistant</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: 2 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e' }} />
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Online · AI-powered</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            {msg.role === 'assistant'
              ? <ReactMarkdown>{msg.content}</ReactMarkdown>
              : msg.content
            }
          </div>
        ))}

        {loading && (
          <div className="message assistant" style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', padding: '0.875rem 1.1rem' }}>
            {[0,1,2].map(i => (
              <div key={i} style={{
                width: 8, height: 8, borderRadius: '50%',
                background: 'var(--accent)',
                animation: `bounce 1s ease ${i * 0.15}s infinite`
              }} />
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick suggestions — only show when few messages */}
      {messages.length <= 2 && (
        <div style={{ padding: '0.75rem 1.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', borderTop: '1px solid var(--border)', background: 'var(--white)' }}>
          {SUGGESTIONS.map(s => (
            <button
              key={s}
              onClick={() => sendMessage(s)}
              className="btn-ghost"
              style={{
                fontSize: '0.76rem', padding: '0.35rem 0.7rem',
                border: '1px solid var(--border)', borderRadius: 'var(--radius-pill)',
                background: 'var(--teal-50)', color: 'var(--teal-700)',
                fontWeight: 500
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="chat-input-container">
        <input
          type="text"
          className="input-field"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about your finances..."
          disabled={loading}
          style={{ flex: 1, fontSize: '0.875rem' }}
        />
        <button
          type="submit"
          className="btn-primary"
          disabled={loading || !input.trim()}
          style={{ padding: '0.65rem 1rem', fontSize: '0.875rem', flexShrink: 0 }}
        >
          Send
        </button>
      </form>

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
