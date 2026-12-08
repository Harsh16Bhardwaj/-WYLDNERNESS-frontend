import { useEffect, useId, useRef, type ReactNode } from 'react';
import { FiX } from 'react-icons/fi';

export function Modal({
  open,
  close,
  title,
  children,
  className = '',
}: {
  open: boolean;
  close: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) {
      return;
    }
    if (open && !element.open) {
      element.showModal();
    }
    if (!open && element.open) {
      element.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={`commerce-dialog ${className}`}
      aria-labelledby={titleId}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <div className="flex items-center justify-between gap-4 border-b border-line pb-5">
        <h2 id={titleId} className="font-display text-2xl font-medium">
          {title}
        </h2>
        <button
          type="button"
          onClick={close}
          className="grid h-11 w-11 place-items-center"
          aria-label={`Close ${title}`}
        >
          <FiX size={23} />
        </button>
      </div>
      {open && children}
    </dialog>
  );
}
