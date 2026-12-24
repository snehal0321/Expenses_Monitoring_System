import { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext.jsx";
import { api } from "./api/client.js";
import Loader  from "./components/Loader.jsx";
import Cluster from "./components/Cluster.jsx";
import Expenses from "./components/Expenses.jsx";
import OwedPanel from "./components/OwedPanel.jsx";
import MonthPicker from "./components/MonthPicker.jsx";
import ProfileMenu from "./components/ProfileMenu.jsx";
import logo from "./assets/FullLogo.png";
import { currentMonth, monthLabel } from "./utils/format.js";
import "./App.css";

export default function App() {
  const { user } = useContext(AuthContext);
  const [month, setMonth] = useState(currentMonth());
  const [clusters, setClusters] = useState([]);
  const [owed, setOwed] = useState([]);
  const [selected, setSelected] = useState(null); // cluster id | "owed" | null
  const [version, setVersion] = useState(0); // bump to refetch everything
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(`Welcome, ${user}`);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    Promise.all([api(`/clusters?month=${month}`), api("/transactions/owed")])
      .then(([c, o]) => { if (alive) { setClusters(c); setOwed(o); setError(""); setLoading(false); } })
      .catch((e) => { if (alive) { setError(e.message); setLoading(false); } });
    return () => { alive = false; };
  }, [month, version]);

  // Keep the selection valid (first cluster by default).
  useEffect(() => {
    if (loading || selected === "owed") return;
    if (!clusters.some((c) => c._id === selected)) setSelected(clusters[0]?._id ?? null);
  }, [clusters, loading, selected]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  function changeMonth(m) {
    setMonth(m);
    setSelected(null);
    setLoading(true);
  }

  const owedTotal = owed.reduce((s, p) => s + Math.max(p.outstanding, 0), 0);
  const people = owed.map((p) => p.person);

  return (
    <div className="app">
      {loading && <Loader />}
      <header className="app-header">
        <img src={logo} alt="Expenses" className="logo" />
        <ProfileMenu />
      </header>

      <main className="app-main">
        <MonthPicker month={month} onChange={changeMonth} />

        {error && (
          <div className="banner banner--error" role="alert">
            <span>{error}</span>
            <button className="btn btn-ghost btn-sm" onClick={refresh}>Retry</button>
          </div>
        )}

        <Cluster
          clusters={clusters}
          selectedId={selected}
          month={month}
          owedTotal={owedTotal}
          hasOwed={owed.length > 0}
          onSelect={setSelected}
          onCreated={(c) => { setSelected(c._id); refresh(); }}
          setLoading={setLoading}
        />

        {loading ? (
          <p className="muted center">Loading… (the server can take a few seconds to wake up)</p>
        ) : selected === "owed" ? (
          <OwedPanel owed={owed} clusters={clusters} onChanged={refresh} notify={setToast} setLoading={setLoading} />
        ) : selected ? (
          <Expenses
            key={selected}
            clusterId={selected}
            version={version}
            clusters={clusters}
            people={people}
            onChanged={refresh}
            onCarried={(c) => { changeMonth(c.month); setSelected(c._id); }}
            onGone={() => { setSelected(null); refresh(); }}
            notify={setToast}
            setLoading={setLoading}
          />
        ) : (
          <p className="empty">
            No clusters in {monthLabel(month)} yet. Tap <strong>New</strong> to create one, e.g. Bazar, Petrol or EMI saving.
          </p>
        )}
      </main>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
