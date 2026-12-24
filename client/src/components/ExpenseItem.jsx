import Icon from "./Icons.jsx";
import { money } from "../utils/format.js";
import "./ExpenseItem.css";

const SIGN = { expense: -1, lent: -1, credit: 1, repaid: 1 };
const LABEL = { credit: "Money in", lent: "Paid for", repaid: "Paid back" };

export default function ExpenseItem({ txn, onEdit, onDelete }) {
  const type = txn.type || "expense";
  const method = txn.method || "account";
  const incoming = SIGN[type] > 0;

  return (
    <li className="txn">
      <div className="txn__main">
        <div className="txn__title">{txn.title}</div>
        <div className="txn__meta">
          <span className={`tag tag--${method}`}>{method === "cash" ? "Cash" : "Account"}</span>
          {LABEL[type] && (
            <span className={`tag tag--${type}`}>{LABEL[type]}{txn.person ? ` · ${txn.person}` : ""}</span>
          )}
          {txn.groupId && <span className="tag">Split</span>}
          {txn.note && <span className="txn__note">{txn.note}</span>}
        </div>
      </div>
      <div className={`txn__amount ${incoming ? "is-in" : "is-out"}`}>
        {incoming ? "+" : "−"}{money(txn.amount)}
      </div>
      <div className="txn__actions">
        <button className="icon-btn" onClick={onEdit} aria-label={`Edit ${txn.title}`}><Icon name="edit" size={16} /></button>
        <button className="icon-btn icon-btn--danger" onClick={onDelete} aria-label={`Delete ${txn.title}`}><Icon name="trash" size={16} /></button>
      </div>
    </li>
  );
}
