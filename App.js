import { useState, useEffect, useMemo } from "react";
import { PlusCircle, Trash2, TrendingUp, Wallet, AlertTriangle, ChevronLeft, ChevronRight, LayoutDashboard, ListFilter, X, Euro, Settings } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const CATEGORIES = [
  { name: "Food",          icon: "🍔", color: "#FF6B6B", bg: "rgba(255,107,107,0.12)" },
  { name: "Transport",     icon: "🚇", color: "#4ECDC4", bg: "rgba(78,205,196,0.12)" },
  { name: "Housing",       icon: "🏠", color: "#A78BFA", bg: "rgba(167,139,250,0.12)" },
  { name: "Health",        icon: "💊", color: "#F472B6", bg: "rgba(244,114,182,0.12)" },
  { name: "Shopping",      icon: "🛍️", color: "#60A5FA", bg: "rgba(96,165,250,0.12)" },
  { name: "Entertainment", icon: "🎬", color: "#FBBF24", bg: "rgba(251,191,36,0.12)" },
  { name: "Other",         icon: "📦", color: "#94A3B8", bg: "rgba(148,163,184,0.12)" },
];

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DEFAULT_BUDGETS = Object.fromEntries(CATEGORIES.map(c => [c.name, 500]));

const fmt = (n) => `€${Number(n).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtShort = (n) => n >= 1000 ? `€${(n/1000).toFixed(1)}k` : `€${Math.round(n)}`;
const now = new Date();

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: "rgba(15,15,28,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "8px 14px", fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: "#e2e8f0" }}>
        <div style={{ color: "#94a3b8", marginBottom: 2 }}>{payload[0].payload.name}</div>
        <div style={{ fontWeight: 500 }}>{fmt(payload[0].value)}</div>
      </div>
    );
  }
  return null;
};

export default function App() {
  const [expenses, setExpenses] = useState(() => { try { return JSON.parse(localStorage.getItem("sl_expenses") || "[]"); } catch { return []; } });
  const [budgets, setBudgets] = useState(() => { try { return JSON.parse(localStorage.getItem("sl_budgets") || JSON.stringify(DEFAULT_BUDGETS)); } catch { return DEFAULT_BUDGETS; } });
  const [tab, setTab] = useState("dashboard");
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [modal, setModal] = useState(null); // 'add' | 'budget' | null
  const [form, setForm] = useState({ amount: "", description: "", category: "Food", date: new Date().toISOString().split("T")[0] });
  const [budgetForm, setBudgetForm] = useState(budgets);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => { localStorage.setItem("sl_expenses", JSON.stringify(expenses)); }, [expenses]);
  useEffect(() => { localStorage.setItem("sl_budgets", JSON.stringify(budgets)); }, [budgets]);

  const changeMonth = (dir) => {
    setAnimKey(k => k + 1);
    if (dir === -1) { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); }
    else { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); }
  };

  const monthExpenses = useMemo(() => expenses.filter(e => { const d = new Date(e.date); return d.getMonth() === viewMonth && d.getFullYear() === viewYear; }), [expenses, viewMonth, viewYear]);
  const totalMonth = useMemo(() => monthExpenses.reduce((s, e) => s + e.amount, 0), [monthExpenses]);

  const byCategory = useMemo(() => {
    const map = {};
    CATEGORIES.forEach(c => { map[c.name] = 0; });
    monthExpenses.forEach(e => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return CATEGORIES.map(c => ({ ...c, total: map[c.name] || 0, budget: budgets[c.name] || 0 }));
  }, [monthExpenses, budgets]);

  const activeCats = byCategory.filter(c => c.total > 0);

  const last6 = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const d = new Date(viewYear, viewMonth - 5 + i, 1);
    const m = d.getMonth(); const y = d.getFullYear();
    return { name: MONTHS_SHORT[m], total: expenses.filter(e => { const ed = new Date(e.date); return ed.getMonth() === m && ed.getFullYear() === y; }).reduce((s, e) => s + e.amount, 0) };
  }), [expenses, viewMonth, viewYear]);

  const alerts = byCategory.filter(c => c.total > 0 && c.budget > 0 && c.total >= c.budget * 0.8);

  const addExpense = () => {
    if (!form.amount || isNaN(form.amount) || +form.amount <= 0) return;
    setExpenses(prev => [{ id: Date.now(), amount: +form.amount, description: form.description || form.category, category: form.category, date: form.date }, ...prev]);
    setForm({ amount: "", description: "", category: "Food", date: new Date().toISOString().split("T")[0] });
    setModal(null);
  };

  const saveBudgets = () => { setBudgets(budgetForm); setModal(null); };

  const groupedByDate = useMemo(() => {
    const groups = {};
    monthExpenses.forEach(e => { if (!groups[e.date]) groups[e.date] = []; groups[e.date].push(e); });
    return Object.entries(groups).sort(([a], [b]) => new Date(b) - new Date(a));
  }, [monthExpenses]);

  return (
    <div style={{ fontFamily: "'Syne', sans-serif", background: "#080810", minHeight: "100vh", color: "#e2e8f0", maxWidth: 430, margin: "0 auto", position: "relative", paddingBottom: 88, overflowX: "hidden" }}>
      <style>{`
        :root { --accent: #818cf8; --accent2: #c084fc; }
        * { box-sizing: border-box; -webkit-font-smoothing: antialiased; }
        ::-webkit-scrollbar { width: 0; }
        input, select { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #e2e8f0; padding: 13px 16px; border-radius: 12px; font-family: 'JetBrains Mono', monospace; font-size: 14px; width: 100%; outline: none; transition: border-color 0.2s, background 0.2s; }
        input:focus, select:focus { border-color: var(--accent); background: rgba(129,140,248,0.06); }
        input::placeholder { color: rgba(148,163,184,0.4); }
        select option { background: #0f0f1e; }
        .btn-ghost { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8; padding: 8px 16px; border-radius: 10px; font-family: 'Syne', sans-serif; font-size: 12px; font-weight: 600; letter-spacing: 0.05em; cursor: pointer; transition: all 0.2s; }
        .btn-ghost:hover { background: rgba(255,255,255,0.08); color: #e2e8f0; }
        .btn-primary { background: linear-gradient(135deg, #6366f1, #8b5cf6); border: none; color: white; padding: 14px; border-radius: 14px; font-family: 'Syne', sans-serif; font-size: 14px; font-weight: 700; letter-spacing: 0.05em; cursor: pointer; width: 100%; transition: opacity 0.2s, transform 0.15s; }
        .btn-primary:hover { opacity: 0.9; } .btn-primary:active { transform: scale(0.98); }
        .card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 20px; }
        .nav-btn { background: none; border: none; color: #475569; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 8px 20px; font-size: 10px; font-family: 'Syne', sans-serif; font-weight: 600; letter-spacing: 0.08em; transition: color 0.2s; }
        .nav-btn.active { color: var(--accent); }
        .cat-chip { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 100px; font-size: 12px; font-weight: 600; cursor: pointer; border: 1.5px solid rgba(255,255,255,0.07); background: rgba(255,255,255,0.03); transition: all 0.2s; color: #94a3b8; }
        .cat-chip.sel { color: white; border-color: var(--accent); background: rgba(99,102,241,0.15); }
        .row-item { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 14px; transition: background 0.15s; cursor: default; }
        .row-item:hover { background: rgba(255,255,255,0.03); }
        .del { background: none; border: none; color: rgba(148,163,184,0.3); cursor: pointer; padding: 6px; border-radius: 8px; transition: all 0.2s; flex-shrink: 0; }
        .del:hover { color: #ef4444; background: rgba(239,68,68,0.1); }
        .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(12px); z-index: 100; display: flex; align-items: flex-end; justify-content: center; animation: fadein 0.2s ease; }
        @keyframes fadein { from { opacity: 0 } to { opacity: 1 } }
        .sheet { background: #0d0d1c; border: 1px solid rgba(255,255,255,0.08); border-radius: 24px 24px 0 0; padding: 28px 20px 36px; width: 100%; max-width: 430px; max-height: 90vh; overflow-y: auto; animation: slideup 0.3s cubic-bezier(0.34,1.56,0.64,1); }
        @keyframes slideup { from { transform: translateY(100%) } to { transform: translateY(0) } }
        .pill { display: inline-block; padding: 3px 10px; border-radius: 100px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; }
        .progress { height: 3px; background: rgba(255,255,255,0.06); border-radius: 100px; overflow: hidden; margin-top: 6px; }
        .progress-fill { height: 100%; border-radius: 100px; transition: width 0.6s cubic-bezier(0.34,1.56,0.64,1); }
        @keyframes float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
        .fab { animation: float 3s ease-in-out infinite; }
        .fab:active { animation: none; transform: scale(0.93); }
        .date-label { font-size: 11px; font-weight: 700; letter-spacing: 0.1em; color: #334155; text-transform: uppercase; margin: 12px 0 6px; padding: 0 4px; }
      `}</style>

      {/* Header */}
      <div style={{ padding: "52px 20px 0", position: "relative" }}>
        {/* Ambient glow */}
        <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 300, height: 200, background: "radial-gradient(ellipse at center, rgba(99,102,241,0.15) 0%, transparent 70%)", pointerEvents: "none" }} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", color: "#f8fafc" }}>Spendlog</div>
            <div style={{ fontSize: 12, color: "#475569", fontFamily: "'JetBrains Mono'", marginTop: 1 }}>expense tracker</div>
          </div>
          <button className="btn-ghost" onClick={() => { setBudgetForm(budgets); setModal("budget"); }}>
            <Settings size={13} style={{ display: "inline", marginRight: 6, verticalAlign: "middle" }} />
            BUDGETS
          </button>
        </div>

        {/* Month navigator */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "24px 0 0", padding: "14px 16px", borderRadius: 16, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <button onClick={() => changeMonth(-1)} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", padding: 4, borderRadius: 8, transition: "color 0.2s" }}>
            <ChevronLeft size={20} />
          </button>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>{MONTHS[viewMonth]}</div>
            <div style={{ fontSize: 11, color: "#475569", fontFamily: "'JetBrains Mono'" }}>{viewYear}</div>
          </div>
          <button onClick={() => changeMonth(1)} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", padding: 4, borderRadius: 8, transition: "color 0.2s" }}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Total hero */}
      <div style={{ padding: "16px 20px 0" }}>
        <div className="card" style={{ padding: "24px 20px", background: "linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(139,92,246,0.07) 100%)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.2), transparent 70%)" }} />
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", color: "#64748b", marginBottom: 8 }}>TOTAL THIS MONTH</div>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: "-0.03em", color: "#f8fafc", lineHeight: 1 }}>{fmt(totalMonth)}</div>
          <div style={{ fontSize: 12, color: "#475569", fontFamily: "'JetBrains Mono'", marginTop: 8 }}>{monthExpenses.length} transaction{monthExpenses.length !== 1 ? "s" : ""}</div>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div style={{ padding: "12px 20px 0" }}>
          {alerts.map(c => {
            const pct = Math.round((c.total / c.budget) * 100);
            const over = c.total >= c.budget;
            return (
              <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 12, background: over ? "rgba(239,68,68,0.08)" : "rgba(251,191,36,0.08)", border: `1px solid ${over ? "rgba(239,68,68,0.25)" : "rgba(251,191,36,0.25)"}`, marginBottom: 8, fontSize: 12 }}>
                <AlertTriangle size={13} color={over ? "#ef4444" : "#fbbf24"} />
                <span style={{ flex: 1, color: over ? "#fca5a5" : "#fde68a", fontWeight: 600 }}>{c.icon} {c.name} — {pct}% of budget {over ? "exceeded" : "used"}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab switcher */}
      <div style={{ display: "flex", gap: 8, padding: "16px 20px 0" }}>
        {[["dashboard", LayoutDashboard, "Overview"], ["list", ListFilter, "Transactions"]].map(([id, Icon, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "11px", borderRadius: 12, border: tab === id ? "1px solid rgba(129,140,248,0.4)" : "1px solid rgba(255,255,255,0.06)", background: tab === id ? "rgba(99,102,241,0.12)" : "rgba(255,255,255,0.02)", color: tab === id ? "#818cf8" : "#475569", fontSize: 12, fontWeight: 700, letterSpacing: "0.05em", cursor: "pointer", transition: "all 0.2s", fontFamily: "'Syne', sans-serif" }}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      {/* Dashboard */}
      {tab === "dashboard" && (
        <div style={{ padding: "16px 20px 0" }}>
          {activeCats.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 0", color: "#1e293b" }}>
              <TrendingUp size={44} style={{ marginBottom: 16, opacity: 0.3 }} />
              <div style={{ fontSize: 14, fontWeight: 600, color: "#334155" }}>No expenses yet</div>
              <div style={{ fontSize: 12, color: "#1e293b", marginTop: 4 }}>Tap + to add your first expense</div>
            </div>
          ) : (
            <>
              {/* Donut */}
              <div className="card" style={{ padding: "20px", marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "#334155", marginBottom: 16 }}>SPENDING BREAKDOWN</div>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <ResponsiveContainer width={130} height={130}>
                    <PieChart>
                      <Pie data={activeCats} cx="50%" cy="50%" innerRadius={38} outerRadius={60} dataKey="total" paddingAngle={4} strokeWidth={0}>
                        {activeCats.map((c, i) => <Cell key={i} fill={c.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ flex: 1 }}>
                    {activeCats.map(c => (
                      <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <div style={{ width: 8, height: 8, borderRadius: 2, background: c.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 12, flex: 1, color: "#94a3b8" }}>{c.icon} {c.name}</span>
                        <span style={{ fontSize: 12, fontWeight: 600, fontFamily: "'JetBrains Mono'", color: "#e2e8f0" }}>{fmtShort(c.total)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Budget progress */}
              <div className="card" style={{ padding: "20px", marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "#334155", marginBottom: 16 }}>BUDGET PROGRESS</div>
                {byCategory.filter(c => c.budget > 0).map(c => {
                  const pct = Math.min((c.total / c.budget) * 100, 100);
                  const over = c.total >= c.budget;
                  return (
                    <div key={c.name} style={{ marginBottom: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{c.icon} {c.name}</span>
                        <span style={{ fontSize: 11, fontFamily: "'JetBrains Mono'", color: over ? "#f87171" : "#64748b" }}>
                          {fmt(c.total)} <span style={{ color: "#1e293b" }}>/ {fmt(c.budget)}</span>
                        </span>
                      </div>
                      <div className="progress">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: over ? "#ef4444" : pct > 70 ? "#fbbf24" : c.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bar chart */}
              <div className="card" style={{ padding: "20px", marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "#334155", marginBottom: 16 }}>6-MONTH TREND</div>
                <ResponsiveContainer width="100%" height={130}>
                  <BarChart data={last6} barSize={28}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#334155", fontFamily: "'JetBrains Mono'" }} axisLine={false} tickLine={false} />
                    <YAxis hide tickFormatter={fmtShort} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                    <Bar dataKey="total" radius={[6,6,2,2]}>
                      {last6.map((entry, i) => (
                        <Cell key={i} fill={i === last6.length - 1 ? "#6366f1" : "rgba(99,102,241,0.3)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}

      {/* Transactions */}
      {tab === "list" && (
        <div style={{ padding: "16px 20px 0" }}>
          {groupedByDate.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 0" }}>
              <Wallet size={44} style={{ marginBottom: 16, opacity: 0.15 }} />
              <div style={{ fontSize: 14, fontWeight: 600, color: "#334155" }}>No transactions</div>
            </div>
          ) : (
            groupedByDate.map(([date, items]) => (
              <div key={date}>
                <div className="date-label">{new Date(date + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</div>
                <div className="card" style={{ overflow: "hidden", marginBottom: 8 }}>
                  {items.map((e, idx) => {
                    const cat = CATEGORIES.find(c => c.name === e.category) || CATEGORIES[6];
                    return (
                      <div key={e.id} className="row-item" style={{ borderBottom: idx < items.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, background: cat.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, flexShrink: 0 }}>{cat.icon}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.description}</div>
                          <div style={{ fontSize: 11, color: "#475569", fontFamily: "'JetBrains Mono'", marginTop: 1 }}>{cat.name}</div>
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "'JetBrains Mono'", color: cat.color, flexShrink: 0, marginRight: 4 }}>{fmt(e.amount)}</div>
                        <button className="del" onClick={() => setExpenses(prev => prev.filter(x => x.id !== e.id))}><X size={13} /></button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* FAB */}
      <button className="fab" onClick={() => setModal("add")} style={{ position: "fixed", bottom: 98, right: "max(16px, calc(50% - 215px + 16px))", width: 56, height: 56, borderRadius: "50%", background: "linear-gradient(135deg, #6366f1, #8b5cf6)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 8px 32px rgba(99,102,241,0.45)", zIndex: 50 }}>
        <PlusCircle size={26} color="white" />
      </button>

      {/* Bottom nav */}
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "rgba(8,8,16,0.95)", backdropFilter: "blur(20px)", borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", zIndex: 50, paddingBottom: "env(safe-area-inset-bottom)" }}>
        {[["dashboard", LayoutDashboard, "OVERVIEW"], ["list", ListFilter, "EXPENSES"]].map(([id, Icon, label]) => (
          <button key={id} className={`nav-btn ${tab === id ? "active" : ""}`} onClick={() => setTab(id)} style={{ flex: 1 }}>
            <Icon size={22} />{label}
          </button>
        ))}
      </div>

      {/* Add Modal */}
      {modal === "add" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.01em" }}>Add Expense</div>
                <div style={{ fontSize: 12, color: "#475569", fontFamily: "'JetBrains Mono'", marginTop: 2 }}>track your spending</div>
              </div>
              <button onClick={() => setModal(null)} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "#64748b", cursor: "pointer", borderRadius: 10, padding: "6px 10px" }}><X size={16} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ position: "relative" }}>
                <Euro size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#4f5d75" }} />
                <input type="number" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} style={{ paddingLeft: 40, fontSize: 22, fontWeight: 700 }} inputMode="decimal" />
              </div>
              <input type="text" placeholder="Description (optional)" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 4 }}>
                {CATEGORIES.map(c => (
                  <button key={c.name} className={`cat-chip ${form.category === c.name ? "sel" : ""}`} onClick={() => setForm(f => ({ ...f, category: c.name }))}>
                    {c.icon} {c.name}
                  </button>
                ))}
              </div>
              <button className="btn-primary" onClick={addExpense} style={{ marginTop: 4 }}>ADD EXPENSE</button>
            </div>
          </div>
        </div>
      )}

      {/* Budget Modal */}
      {modal === "budget" && (
        <div className="overlay" onClick={() => setModal(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>Monthly Budgets</div>
                <div style={{ fontSize: 12, color: "#475569", fontFamily: "'JetBrains Mono'", marginTop: 2 }}>set limits per category</div>
              </div>
              <button onClick={() => setModal(null)} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "#64748b", cursor: "pointer", borderRadius: 10, padding: "6px 10px" }}><X size={16} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {CATEGORIES.map(c => (
                <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: c.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, flexShrink: 0 }}>{c.icon}</div>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{c.name}</span>
                  <div style={{ position: "relative", width: 110 }}>
                    <Euro size={12} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#4f5d75" }} />
                    <input type="number" value={budgetForm[c.name]} onChange={e => setBudgetForm(f => ({ ...f, [c.name]: +e.target.value }))} style={{ paddingLeft: 28, width: "100%", textAlign: "right" }} />
                  </div>
                </div>
              ))}
              <button className="btn-primary" onClick={saveBudgets} style={{ marginTop: 8 }}>SAVE BUDGETS</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
