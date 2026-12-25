import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import './Dialog.css';

interface DialogProps {
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  maxWidth?: number;
  /** Leave out the heading and its close button; the title is only spoken. */
  bare?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * The one modal surface. The browser keeps focus inside it and the page behind
 * it inert; this adds closing on Escape and on the backdrop, and hands focus
 * back to where it came from.
 *
 * An element marked `data-autofocus` takes focus when the dialog opens.
 */
export function Dialog({ title, icon, onClose, maxWidth = 560, bare = false, className = '', children }: DialogProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);

  useLayoutEffect(() => {
    const element = dialog.current!;
    const cameFrom = document.activeElement;
    element.showModal();
    (element.querySelector<HTMLElement>('[data-autofocus]') ?? element).focus();
    document.documentElement.classList.add('is-locked');
    return () => {
      element.close();
      // A dialog can open over a release's sheet, which still holds the page.
      if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('is-locked');
      if (cameFrom instanceof HTMLElement && cameFrom.isConnected) cameFrom.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={`dialog ${className}`}
      aria-labelledby={bare ? undefined : titleId}
      aria-label={bare ? title : undefined}
      tabIndex={-1}
      style={{ maxWidth }}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      // Selecting text and letting go outside is not a press on the backdrop.
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedBackdrop.current) onClose();
      }}
    >
      {!bare && (
        <div className="dialog-head">
          <button type="button" className="icon-btn dialog-x" onClick={onClose} aria-label="Close">
            <X aria-hidden="true" />
          </button>
          <h2 id={titleId}>{title}</h2>
          {icon}
        </div>
      )}
      <div className={bare ? 'dialog-bare' : 'dialog-body'}>{children}</div>
    </dialog>
  );
}
