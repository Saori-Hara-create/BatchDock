import { useEffect, useId, useRef } from 'react';

// Native <dialog> modal following modern-web-guidance: dialog
// No redundant role="dialog" or aria-modal; browser handles inert, focus trap & Esc.
export function ModalDialog({ open, title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    const handleClose = () => {
      dlg.returnValue = '';
      onClose?.();
    };
    dlg.addEventListener('close', handleClose);
    return () => dlg.removeEventListener('close', handleClose);
  }, [onClose]);

  return (
    <dialog ref={ref} aria-labelledby={titleId}>
      <div className="dlg-head">
        <h1 id={titleId}>{title}</h1>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-label="Đóng hộp thoại"
          onClick={() => ref.current?.close()}
        >
          Đóng
        </button>
      </div>
      {open ? children : null}
    </dialog>
  );
}
