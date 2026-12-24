import { useState } from "react";
import ClusterForm from "./ClusterForm.jsx";
import Icon from "./Icons.jsx";
import { money } from "../utils/format.js";
import "./Cluster.css";

// Horizontal, scrollable list of this month's clusters (+ "Owed to me").
export default function Cluster({ clusters, selectedId, month, owedTotal, hasOwed, onSelect, onCreated ,setLoading}) {
  const [showForm, setShowForm] = useState(false);

  return (
    <>
      <nav className="clusters" aria-label="Clusters">
        {clusters.map((c) => (
          <button key={c._id} className={`chip ${selectedId === c._id ? "active" : ""}`} onClick={() => onSelect(c._id)}>
            <span className="chip__title">{c.title}</span>
            <span className={`chip__balance ${c.summary.balance < 0 ? "neg" : ""}`}>{money(c.summary.balance)}</span>
          </button>
        ))}
        {hasOwed && (
          <button className={`chip chip--owed ${selectedId === "owed" ? "active" : ""}`} onClick={() => onSelect("owed")}>
            <span className="chip__title">Owed to me</span>
            <span className="chip__balance">{money(owedTotal)}</span>
          </button>
        )}
        <button className="chip chip--add" onClick={() => setShowForm(true)} aria-label="New cluster">
          <Icon name="plus" /> New
        </button>
      </nav>
      {showForm && (
        <ClusterForm
          month={month}
          onClose={() => setShowForm(false)}
          onCreated={(created) => { setShowForm(false); onCreated(created); }}
          setLoading={setLoading}
        />
      )}
    </>
  );
}
