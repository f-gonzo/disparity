'use client';

import Icon from '@/components/Icon';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './atlas.module.css';

export default function SidePanel({ title, closeLabel, onClose, children }: {
  title: string; closeLabel: string; onClose: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    closeButton.current?.focus();
  }, [title]);

  function close() {
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className={styles.sidePanel} aria-labelledby={titleId}
      onClose={onClose} onClick={event => {
        if (event.target === event.currentTarget) close();
      }}>
      <div className={styles.panelInterior}>
        <div className={styles.panelHeader}>
          <h2 id={titleId}>{title}</h2>
          <button type="button" ref={closeButton} onClick={close} aria-label={closeLabel}><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
