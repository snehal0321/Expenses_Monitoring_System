import { useEffect, useState } from "react";
import ExpenseItem from "./ExpenseItem.jsx";
import TransactionForm from "./TransactionForm.jsx";
import { ConfirmDialog } from "./Modal.jsx";
import Modal from "./Modal.jsx";
import { api } from "../api/client.js";
import { money, dayLabel, monthLabel, shiftMonth } from "../utils/format.js";
import "./Expenses.css";

// Everything for one cluster: balance summary, actions and the ledger.
export default function Expenses({ clusterId, version, clusters, people, onChanged, onCarried, onGone, notify,setLoading }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null); // { type } or { txn }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmCluster, setConfirmCluster] = useState(false);
  const [carrying, setCarrying] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api(`/clusters/${clusterId}`)
      .then((d) => { if (alive) { setData(d); setError(""); } })
      .catch((e) => alive && setError(e.message));
    setLoading(false);
    return () => { alive = false; };
  }, [clusterId, version]);

  if (error && !data) return <div className="banner banner--error">{error}</div>;
  if (!data) return <p className="muted center">Loading…</p>;

  const { cluster, summary, transactions } = data;
  const groups = [];
  for (const t of transactions) {
    const day = t.date.slice(0, 10);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(t); else groups.push({ day, items: [t] });
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api(`/transactions/${toDelete._id}`, { method: "DELETE" });
      setToDelete(null);
      notify("Deleted");
      onChanged();
    } catch (e) {
      notify(e.message);
    }
    setDeleting(false);
  }

  async function carry() {
    setCarrying(true);
    try {
      const created = await api(`/clusters/${clusterId}/carry`, { method: "POST" });
      notify(`Carried to ${monthLabel(created.month)}`);
      onCarried(created);
    } catch (e) {
      notify(e.message);
    }
    setCarrying(false);
  }

  return (
    <section className="cluster-view">
      <div className="summary">
        <div className="summary__top">
          <h2>{cluster.title}</h2>
          <span className="muted">Balance</span>
        </div>
        <div className={`summary__balance ${summary.balance < 0 ? "neg" : ""}`}>{money(summary.balance)}</div>
        <div className="summary__split">
          <span>Cash <strong className={summary.cash < 0 ? "neg" : ""}>{money(summary.cash)}</strong></span>
          <span>Account <strong className={summary.account < 0 ? "neg" : ""}>{money(summary.account)}</strong></span>
        </div>
        <dl className="summary__stats">
          <div><dt>Credited</dt><dd>{money(summary.credited)}</dd></div>
          <div><dt>Spent</dt><dd>{money(summary.spent)}</dd></div>
          {summary.lent > 0 && <div><dt>Lent</dt><dd>{money(summary.lent)}</dd></div>}
          {summary.repaid > 0 && <div><dt>Repaid</dt><dd>{money(summary.repaid)}</dd></div>}
        </dl>
      </div>

      <div className="actions">
        <button className="btn btn-primary" onClick={() => setForm({ type: "expense" })}>+ Expense</button>
        <button className="btn btn-soft" onClick={() => setForm({ type: "credit" })}>Money in</button>
        <button className="btn btn-soft" onClick={() => setForm({ type: "lent" })}>Paid for someone</button>
      </div>

      {groups.length === 0 ? (
        <p className="empty">No transactions yet. Tap “+ Expense” to add the first one.</p>
      ) : (
        groups.map((g) => (
          <div key={g.day} className="day">
            <h3 className="day__label">{dayLabel(g.day)}</h3>
            <ul className="txn-list">
              {g.items.map((t) => (
                <ExpenseItem key={t._id} txn={t} onEdit={() => setForm({ txn: t })} onDelete={() => setToDelete(t)} />
              ))}
            </ul>
          </div>
        ))
      )}

      <div className="cluster-footer">
        <button className="btn btn-ghost btn-sm" onClick={carry} disabled={carrying}>
          {carrying ? "Carrying…" : `Carry balance to ${monthLabel(shiftMonth(cluster.month, 1))}`}
        </button>
        <button className="btn btn-ghost btn-sm btn-danger-text" onClick={() => setConfirmCluster(true)}>Delete cluster</button>
      </div>

      {form && (
        <TransactionForm
          type={form.type}
          txn={form.txn}
          clusters={clusters}
          clusterId={clusterId}
          people={people}
          onClose={() => setForm(null)}
          onSaved={(msg) => { setForm(null); notify(msg); onChanged(); }}
          setLoading={setLoading}
        />
      )}

      {toDelete && (
        <ConfirmDialog title="Delete this entry?" danger confirmLabel="Delete" busy={deleting}
          onConfirm={confirmDelete} onCancel={() => setToDelete(null)}>
          <p><strong>{toDelete.title}</strong> · {money(toDelete.amount)}</p>
          {toDelete.groupId && <p className="hint">This payment was split across clusters; every part will be deleted.</p>}
        </ConfirmDialog>
      )}

      {confirmCluster && (
        <DeleteClusterDialog
          cluster={cluster}
          count={transactions.length}
          others={clusters.filter((c) => c._id !== clusterId)}
          onClose={() => setConfirmCluster(false)}
          onDeleted={() => { setConfirmCluster(false); notify("Cluster deleted"); onGone(); }}
        />
      )}
    </section>
  );
}

// Deleting a cluster that holds money asks what to do with it first.
function DeleteClusterDialog({ cluster, count, others, onClose, onDeleted }) {
  const hasData = count > 0 || cluster.balance > 0;
  const [choice, setChoice] = useState(others[0]?._id || "force");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    try {
      const query = !hasData ? "" : choice === "force" ? "?force=1" : `?moveTo=${choice}`;
      await api(`/clusters/${cluster._id}${query}`, { method: "DELETE" });
      onDeleted();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} title={`Delete “${cluster.title}”?`}>
      <div className="modal__body">
        {!hasData ? <p>This cluster is empty.</p> : (
          <>
            <p>It has {count} {count === 1 ? "entry" : "entries"}{cluster.balance > 0 ? ` and an opening balance of ${money(cluster.balance)}` : ""}. What should happen to them?</p>
            <label className="field">
              <select value={choice} onChange={(e) => setChoice(e.target.value)}>
                {others.map((c) => <option key={c._id} value={c._id}>Move everything to “{c.title}”</option>)}
                <option value="force">Delete everything permanently</option>
              </select>
            </label>
          </>
        )}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal__actions">
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn btn-danger" onClick={run} disabled={busy}>{busy ? "Working…" : "Delete cluster"}</button>
      </div>
    </Modal>
  );
}
