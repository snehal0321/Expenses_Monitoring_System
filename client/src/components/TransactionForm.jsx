import { useState } from "react";
import Modal from "./Modal.jsx";
import { api } from "../api/client.js";
import { todayISO, money } from "../utils/format.js";

const COPY = {
  expense: { title: "Add expense", what: "What was it for?", method: "Paid with", save: "Save expense" },
  credit: { title: "Money in", what: "From / note", method: "Received in", save: "Add money" },
  lent: { title: "Paid for someone", what: "What was it for?", method: "Paid with", save: "Save" },
  repaid: { title: "Received money back", what: "Note", method: "Received in", save: "Save" },
};

// Handles add + edit for all four kinds of transaction.
//  - expense : money you spent
//  - credit  : money added to a cluster (salary, someone gave you money…)
//  - lent    : you paid for someone else (tracked in "Owed to me")
//  - repaid  : that person paid you back
export default function TransactionForm({ type, txn, clusters, clusterId, people = [], prefill = {}, onClose, onSaved, setLoading, presentation = "modal" }) {
  const editing = !!txn;
  const kind = editing ? txn.type || "expense" : type;
  const copy = COPY[kind];

  const [amount, setAmount] = useState(editing ? String(txn.amount) : prefill.amount ? String(prefill.amount) : "");
  const [title, setTitle] = useState(editing ? txn.title : prefill.title || "");
  const [date, setDate] = useState(editing ? txn.date.slice(0, 10) : todayISO());
  const [method, setMethod] = useState(editing ? txn.method || "account" : "account");
  const [person, setPerson] = useState(editing ? txn.person || "" : prefill.person || "");
  const [note, setNote] = useState(editing ? txn.note || "" : "");
  const [parts, setParts] = useState([{ clusterId: clusterId || clusters[0]?._id || "", amount: "" }]);
  const [split, setSplit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const needsPerson = kind === "lent" || kind === "repaid";
  const canSplit = !editing && (kind === "expense" || kind === "lent") && clusters.length > 1;
  const askCluster = !editing && (!clusterId || split);
  const total = split ? parts.reduce((s, p) => s + (Number(p.amount) || 0), 0) : Number(amount) || 0;

  const setPart = (i, patch) => setParts((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  function toggleSplit() {
    if (!split) {
      const other = clusters.find((c) => c._id !== parts[0].clusterId);
      setParts([{ clusterId: parts[0].clusterId, amount }, { clusterId: other?._id || "", amount: "" }]);
    } else {
      setAmount(total ? String(total) : "");
      setParts([parts[0]]);
    }
    setSplit(!split);
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!(total > 0)) return setError("Enter an amount above 0");
    const finalTitle = title.trim() ||
      (kind === "credit" ? "Money in" : kind === "repaid" ? `Paid back by ${person.trim()}` : "");
    if (!finalTitle) return setError("Add a title");
    if (needsPerson && !person.trim()) return setError("Enter the person's name");

    setBusy(true);
    setLoading(true);
    try {
      if (editing) {
        await api(`/transactions/${txn._id}`, {
          method: "PATCH",
          body: { title: finalTitle, amount: Number(amount), date, method, person, note },
        });
      } else {
        const splits = split
          ? parts.filter((p) => Number(p.amount) > 0).map((p) => ({ clusterId: p.clusterId, amount: Number(p.amount) }))
          : [{ clusterId: parts[0].clusterId, amount: Number(amount) }];
        await api("/transactions", {
          method: "POST",
          body: { type: kind, title: finalTitle, date, method, person, note, splits },
        });
      }
      onSaved(editing ? "Updated" : "Saved");
    } catch (err) {
      setError(err.message);
      setBusy(false);
      setLoading(false);
    }
  }

  const clusterSelect = (i) => (
    <select value={parts[i].clusterId} onChange={(e) => setPart(i, { clusterId: e.target.value })} aria-label="Cluster">
      {clusters.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
    </select>
  );

  const formContent = (
    <form onSubmit={submit} className="form">
      {!split && (
        <label className="field">
          <span>Amount (₹)</span>
          <input type="number" inputMode="decimal" step="0.01" min="0" value={amount}
            onChange={(e) => setAmount(e.target.value)} placeholder="0" autoFocus />
        </label>
      )}
  
      {askCluster && !split && (
        <label className="field">
          <span>{kind === "credit" || kind === "repaid" ? "Add to cluster" : "Cluster"}</span>
          {clusterSelect(0)}
        </label>
      )}
  
      {split && (
        <div className="field">
          <span>Split across clusters</span>
          {parts.map((p, i) => (
            <div className="split-row" key={i}>
              {clusterSelect(i)}
              <input type="number" inputMode="decimal" step="0.01" min="0" value={p.amount}
                onChange={(e) => setPart(i, { amount: e.target.value })} placeholder="₹" aria-label="Amount" />
              {parts.length > 2 && (
                <button type="button" className="icon-btn" aria-label="Remove part"
                  onClick={() => setParts(parts.filter((_, j) => j !== i))}>×</button>
              )}
            </div>
          ))}
          <div className="split-foot">
            {parts.length < Math.min(clusters.length, 6) && (
              <button type="button" className="link-btn"
                onClick={() => setParts([...parts, { clusterId: clusters.find((c) => !parts.some((p) => p.clusterId === c._id))?._id || "", amount: "" }])}>
                + Add another cluster
              </button>
            )}
            <strong>Total {money(total)}</strong>
          </div>
        </div>
      )}
  
      <label className="field">
        <span>{copy.what}</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === "expense" ? "e.g. Petrol, vegetables" : ""} />
      </label>
  
      {needsPerson && (
        <label className="field">
          <span>{kind === "lent" ? "Paid for (name)" : "Received from (name)"}</span>
          <input value={person} onChange={(e) => setPerson(e.target.value)} list="people" placeholder="e.g. Person Name" />
          <datalist id="people">{people.map((p) => <option key={p} value={p} />)}</datalist>
        </label>
      )}
  
      <div className="field">
        <span>{copy.method}</span>
        <div className="segmented">
          {["account", "cash"].map((m) => (
            <label key={m} className={method === m ? "on" : ""}>
              <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} />
              {m === "cash" ? "Cash" : "Account"}
            </label>
          ))}
        </div>
      </div>
  
      <label className="field">
        <span>Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
  
      <label className="field">
        <span>Note (optional)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
  
      {editing && txn.groupId && (
        <p className="hint">Part of a split payment: title, date and method change for every part; the amount only for this part.</p>
      )}
      {canSplit && (
        <button type="button" className="link-btn" onClick={toggleSplit}>
          {split ? "Pay from one cluster only" : "Split across clusters (e.g. part bazar, part personal)"}
        </button>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal__actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : copy.save}</button>
      </div>
    </form>
  );

  if (presentation === "page") {
    return (
      <section className="quick-add-form">
        <h1>{editing ? `Edit ${copy.title.toLowerCase()}` : copy.title}</h1>
        {formContent}
      </section>
    );
  }

  return (
    <Modal onClose={onClose} title={editing ? `Edit ${copy.title.toLowerCase()}` : copy.title}>
      {formContent}
    </Modal>
  );
}
