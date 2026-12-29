import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "./api/client.js";
import TransactionForm from "./components/TransactionForm.jsx";
import Loader  from "./components/Loader.jsx";
import { currentMonth } from "./utils/format.js";
import "./QuickAdd.css";

export default function QuickAdd() {
  const navigate = useNavigate();
  const [clusters, setClusters] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api(`/clusters?month=${currentMonth()}`),
      api("/transactions/owed"),
    ])
      .then(([clusterData, owedData]) => {
        if (!active) return;
        setClusters(clusterData);
        setPeople(owedData.map((entry) => entry.person));
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load the expense form.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  return (
    <main className="quick-add-page">
      {loading && <Loader />}
      
      <header className="quick-add-header">
        <button type="button" className="btn btn-ghost" onClick={() => navigate("/")}>
          ← Back
        </button>
        <span>Expenses</span>
      </header>

      {loading ? (
        <p className="muted center quick-add-status">Loading your expense details…</p>
      ) : error ? (
        <section className="quick-add-message" role="alert">
          <p className="form-error">{error}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Try again</button>
        </section>
      ) : clusters.length === 0 ? (
        <section className="quick-add-message">
          <h1>No budget group for this month</h1>
          <p className="muted">Create a cluster in the main app before adding an expense.</p>
          <button className="btn btn-primary" onClick={() => navigate("/")}>Open Expenses</button>
        </section>
      ) : (
        <TransactionForm
          type="expense"
          clusters={clusters}
          people={people}
          onClose={() => navigate("/")}
          onSaved={() => window.location.reload()}//navigate("/quick-add", { replace: true })}
          setLoading={setSaving}
          presentation="page"
        />
      )}
      {saving && <span className="sr-only" role="status">Saving expense…</span>}
    </main>
  );
}
