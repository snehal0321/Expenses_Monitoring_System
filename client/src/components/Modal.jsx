import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";
import "./Modal.css";

// Bottom sheet on phones, centered card on desktop. Closes on Esc or when
// the backdrop is clicked.
export default function Modal({ open = true, onClose, title, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && open && !dialog.open) dialog.showModal();
  }, [open]);

  if (!open) return null;
  return createPortal(
    <dialog
      ref={ref}
      className="modal"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="modal__panel">
        {title && <h2 className="modal__title">{title}</h2>}
        {children}
      </div>
    </dialog>,
    document.body
  );
}

export function ConfirmDialog({ title, children, confirmLabel = "Confirm", danger, busy, error, onConfirm, onCancel }) {
  return (
    <Modal onClose={onCancel} title={title}>
      <div className="modal__body">{children}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal__actions">
        <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={busy}>
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
