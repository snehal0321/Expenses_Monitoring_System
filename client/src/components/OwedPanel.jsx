import { useState } from "react";
import TransactionForm from "./TransactionForm.jsx";
import { money } from "../utils/format.js";
import "./Expenses.css";

// People you paid for who haven't paid you back yet.
export default function OwedPanel({ owed, clusters, onChanged, notify ,setLoading}) {
  const [receiving, setReceiving] = useState(null);
  const open = owed.filter((p) => p.outstanding > 0);
  const settled = owed.length - open.length;
  const total = open.reduce((s, p) => s + p.outstanding, 0);

  return (
    <section className="cluster-view">
      <div className="summary">
        <div className="summary__top"><h2>Owed to me</h2></div>
        <div className="summary__balance">{money(total)}</div>
        <p className="muted">Add “Paid for someone” inside a cluster. When they pay you back, record it here.</p>
      </div>

      {open.length === 0 ? (
        <p className="empty">Nobody owes you anything right now.</p>
      ) : (
        <ul className="txn-list">
          {open.map((p) => (
            <li className="txn" key={p.person}>
              <div className="txn__main">
                <div className="txn__title">{p.person}</div>
                <div className="txn__meta"><span className="txn__note">Paid for {money(p.lent)} · got back {money(p.repaid)}</span></div>
              </div>
              <div className="txn__amount is-out">{money(p.outstanding)}</div>
              <button className="btn btn-soft btn-sm" disabled={clusters.length === 0} onClick={() => setReceiving(p)}>Got it back</button>
            </li>
          ))}
        </ul>
      )}
      {settled > 0 && <p className="muted center">{settled} settled {settled === 1 ? "person" : "people"}</p>}
      {clusters.length === 0 && <p className="hint center">Create a cluster for this month first, so the money has somewhere to go.</p>}

      {receiving && (
        <TransactionForm
          type="repaid"
          clusters={clusters}
          clusterId={null}
          people={owed.map((p) => p.person)}
          prefill={{ person: receiving.person, amount: receiving.outstanding }}
          onClose={() => setReceiving(null)}
          onSaved={(msg) => { setReceiving(null); notify(msg); onChanged(); }}
          setLoading={setLoading}
        />
      )}
    </section>
  );
}
