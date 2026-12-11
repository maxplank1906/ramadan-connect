import { useEffect, useId, useRef } from "react";
import type { MouseEvent, ReactNode, SyntheticEvent } from "react";
import { Button } from "./Button";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  showCancel?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmationDialog({
  cancelLabel = "Go back",
  children,
  confirmLabel,
  description,
  onClose,
  onConfirm,
  open,
  showCancel = true,
  title,
}: ConfirmationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      className="m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto animate-toast rounded-3xl border border-forest/10 bg-white p-0 text-ink shadow-2xl backdrop:bg-night/60 backdrop:backdrop-blur-sm"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      ref={dialogRef}
    >
      <div className="p-5 sm:p-7">
        <h2 className="font-display text-2xl leading-tight text-forest" id={titleId}>{title}</h2>
        <p className="mt-3 text-sm leading-6 text-ink/70" id={descriptionId}>{description}</p>
        {children}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {showCancel ? (
            <Button onClick={onClose} type="button" variant="secondary">{cancelLabel}</Button>
          ) : null}
          <Button onClick={onConfirm} type="button">{confirmLabel}</Button>
        </div>
      </div>
    </dialog>
  );
}
