import { useState, useRef, useEffect } from 'react'
import { Bot, Send, User, Sparkles, Zap } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const suggestions = {
  manager: ["Summarize today's progress across all projects", "Which employees have overdue tasks?", "Who is the top performer this month?", "Generate a weekly team report"],
  team_lead: ["Summarize my team's tasks today", "Who on my team is stuck or overdue?", "Generate a standup report for my team", "What tasks are due this week?"],
  employee: ["What should I focus on today?", "How many tasks did I complete this week?", "What are my high priority tasks?", "Show me my overdue tasks"],
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', animation: 'slideUp 0.2s ease' }}>
      <div style={{ width: 32, height: 32, borderRadius: 10, background: isUser ? 'var(--bg3)' : 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid var(--border)' }}>
        {isUser ? <User size={14} color="var(--text2)" /> : <Bot size={14} color="white" />}
      </div>
      <div style={{ flex: 1, paddingTop: 4 }}>
        <div style={{ fontSize: '0.78rem', color: 'var(--text3)', marginBottom: 4, fontWeight: 600 }}>{isUser ? 'You' : 'TaskFlow AI'}</div>
        <div style={{ background: isUser ? 'var(--bg3)' : 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '0 12px 12px 12px', padding: '10px 14px', fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
          {msg.content}
        </div>
      </div>
    </div>
  )
}

export default function AIAssistant() {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (text) => {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')
    setMessages(m => [...m, { role: 'user', content: msg }])
    setLoading(true)
    try {
      const res = await api.post('/ai/chat', { message: msg })
      setMessages(m => [...m, { role: 'assistant', content: res.data.reply }])
    } catch {
      setMessages(m => [...m, { role: 'assistant', content: "Sorry, I couldn't process that. Please try again." }])
    } finally { setLoading(false) }
  }

  const roleSuggestions = suggestions[user?.role] || suggestions.employee

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', gap: 0 }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bot size={18} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>AI Assistant</h1>
            <p style={{ color: 'var(--text2)', fontSize: '0.78rem' }}>Powered by Claude · Reads your live workspace data</p>
          </div>
        </div>
      </div>

      {/* Chat area */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 16 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 16px' }}>
            <div style={{ width: 60, height: 60, borderRadius: 20, background: 'var(--accent-glow)', border: '1px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Sparkles size={28} color="var(--accent)" />
            </div>
            <h2 style={{ fontWeight: 700, marginBottom: 8 }}>How can I help you today?</h2>
            <p style={{ color: 'var(--text2)', fontSize: '0.88rem', marginBottom: 24 }}>I have access to your live projects, tasks, and team data. Ask me anything!</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 440, margin: '0 auto' }}>
              {roleSuggestions.map((s, i) => (
                <button key={i} onClick={() => send(s)}
                  style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 16px', cursor: 'pointer', color: 'var(--text2)', fontFamily: 'var(--font)', fontSize: '0.87rem', textAlign: 'left', transition: 'all 0.15s' }}
                  onMouseEnter={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'var(--text)' }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text2)' }}>
                  <Zap size={12} style={{ marginRight: 8, color: 'var(--accent)', verticalAlign: 'middle' }} />
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Bot size={14} color="white" />
            </div>
            <div style={{ paddingTop: 4 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text3)', marginBottom: 4, fontWeight: 600 }}>TaskFlow AI</div>
              <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '0 12px 12px 12px', padding: '10px 14px', display: 'flex', gap: 5, alignItems: 'center' }}>
                {[0, 0.2, 0.4].map((d, i) => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: `pulse 1.2s ${d}s infinite` }} />)}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            className="input"
            placeholder="Ask about your tasks, team, projects..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            disabled={loading}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()} style={{ padding: '10px 16px' }}>
            <Send size={16} />
          </button>
        </div>
        <p style={{ color: 'var(--text3)', fontSize: '0.72rem', marginTop: 8 }}>AI reads your live workspace data. Press Enter to send.</p>
      </div>
    </div>
  )
}
