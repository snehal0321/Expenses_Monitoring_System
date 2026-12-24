import Icon from "./Icons.jsx";
import { shiftMonth, monthLabel, currentMonth } from "../utils/format.js";

export default function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker">
      <button className="icon-btn" onClick={() => onChange(shiftMonth(month, -1))} aria-label="Previous month">
        <Icon name="left" />
      </button>
      <label className="month-picker__label">
        <span>{monthLabel(month)}</span>
        <input type="month" value={month} onChange={(e) => e.target.value && onChange(e.target.value)} aria-label="Pick month" />
      </label>
      <button className="icon-btn" onClick={() => onChange(shiftMonth(month, 1))} aria-label="Next month">
        <Icon name="right" />
      </button>
      {month !== currentMonth() && (
        <button className="btn btn-ghost btn-sm" onClick={() => onChange(currentMonth())}>Today</button>
      )}
    </div>
  );
}
