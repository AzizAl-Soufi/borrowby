'use client';

import { useId, useRef, type ReactNode } from 'react';
import { Button } from './button';
import styles from './confirm-dialog.module.css';

interface ConfirmDialogProps {
  /** Label of the button that opens the dialog. The browser gives it the focus back afterwards. */
  trigger: string;
  title: string;
  confirm: string;
  onConfirm?: () => void;
  /** What will happen. */
  children: ReactNode;
}

export function ConfirmDialog({ trigger, title, confirm, onConfirm, children }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const close = () => dialog.current?.close();
  return (
    <>
      <Button variant="ghost" onClick={() => dialog.current?.showModal()}>{trigger}</Button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`}>
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-text`}>{children}</p>
        <div className={styles.actions}>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button onClick={() => { onConfirm?.(); close(); }}>{confirm}</Button>
        </div>
      </dialog>
    </>
  );
}
