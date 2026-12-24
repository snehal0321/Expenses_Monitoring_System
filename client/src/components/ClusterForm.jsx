import { useState } from "react";
import Modal from "./Modal.jsx";
import { api } from "../api/client.js";
import { monthLabel } from "../utils/format.js";

export default function ClusterForm({ month, onClose, onCreated ,setLoading}) {
  const [title, setTitle] = useState("");
  const [balance, setBalance] = useState("");
  const [method, setMethod] = useState("account");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (!title.trim()) return setError("Give the cluster a name");
    setBusy(true);
    setLoading(true);
    setError("");
    try {
      const created = await api("/clusters", {
        method: "POST",
        body: { title, balance: Number(balance) || 0, openingMethod: method, month },
      });
      onCreated(created);
    } catch (err) {
      setError(err.message);
      setBusy(false);
      setLoading(false);
    }
  }

  return (
    <Modal onClose={onClose} title={`New cluster · ${monthLabel(month)}`}>
      <form onSubmit={submit} className="form">
        <label className="field">
          <span>Name</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Bazar, Petrol, EMI saving" autoFocus />
        </label>
        <label className="field">
          <span>Opening amount (optional)</span>
          <input type="number" inputMode="decimal" step="0.01" min="0" value={balance}
            onChange={(e) => setBalance(e.target.value)} placeholder="0" />
        </label>
        <div className="field">
          <span>Opening amount is in</span>
          <div className="segmented">
            {["account", "cash"].map((m) => (
              <label key={m} className={method === m ? "on" : ""}>
                <input type="radio" name="opening-method" checked={method === m} onChange={() => setMethod(m)} />
                {m === "cash" ? "Cash" : "Account"}
              </label>
            ))}
          </div>
        </div>
        <p className="hint">Add more money later with “Money in”, so every credit stays on record.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal__actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Create"}</button>
        </div>
      </form>
    </Modal>
  );
}
