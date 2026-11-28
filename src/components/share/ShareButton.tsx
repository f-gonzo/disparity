'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createReportId, formatShare, type Locale, type ReportState } from '@/lib/contracts';
import { metricLabel, type ShareReport } from '@/lib/share-model';
import { drawStory } from '@/lib/share-story';
import styles from './share.module.css';

type ExportKind = 'png' | 'mp4';
type MediaFile = { file: File; url: string };

export default function ShareButton({ state, disabled = false }: { state: ReportState; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const copy = labels[state.locale];

  return (
    <>
      <button
        className={styles.trigger}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span>{copy.share}</span><span aria-hidden="true">↗</span>
      </button>
      {open && <ShareDialog key={createReportId(state)} state={state} close={() => setOpen(false)} />}
    </>
  );
}

function ShareDialog({ state, close }: { state: ReportState; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const exportController = useRef<AbortController | null>(null);
  const assetUrls = useRef(new Set<string>());
  const titleId = useId();
  const copy = labels[state.locale];
  const id = createReportId(state);
  const link = new URL('/s/' + id, window.location.origin).href;
  const [report, setReport] = useState<ShareReport | null>(null);
  const [media, setMedia] = useState<Partial<Record<ExportKind, MediaFile>>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<ExportKind | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const abort = new AbortController();
    const urls = assetUrls.current;
    fetch('/api/share/' + encodeURIComponent(id), { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Share report is unavailable.');
        return response.json() as Promise<ShareReport>;
      })
      .then(setReport)
      .catch(() => {
        if (!abort.signal.aborted) setMessage(copy.unavailable);
      });

    return () => {
      abort.abort();
      exportController.current?.abort();
      exportController.current = null;
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
      element?.close();
    };
  }, [copy.unavailable, id]);

  useEffect(() => {
    if (!report || !canvas.current) return;
    const preview = canvas.current.getContext('2d');
    if (preview) drawStory(preview, canvas.current.width, canvas.current.height, report);
  }, [report]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage(copy.copied);
    } catch {
      const input = dialog.current?.querySelector('input');
      input?.focus();
      input?.select();
      setMessage(copy.selected);
    }
  }

  async function share(items: ShareData) {
    try {
      await navigator.share(items);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (items.url) await copyLink();
      else setMessage(copy.fileShareFailed);
    }
  }

  async function createFile(kind: ExportKind) {
    if (!report || exportController.current) return;
    const abort = new AbortController();
    exportController.current = abort;
    setMessage('');
    setProgress(null);
    setBusy(kind);

    try {
      const { makePng, makeVideo } = await import('@/lib/share-browser');
      const content = kind === 'png'
        ? await makePng(report)
        : await makeVideo(report, id, abort.signal, setProgress);
      abort.signal.throwIfAborted();
      const file = new File([content], 'disparity-' + state.territory.toLowerCase() + '-' + state.year + '.' + kind, {
        type: kind === 'png' ? 'image/png' : 'video/mp4',
      });
      const url = URL.createObjectURL(file);
      assetUrls.current.add(url);
      setMedia((previous) => ({ ...previous, [kind]: { file, url } }));
      setMessage(kind === 'png' ? copy.pngReady : copy.mp4Ready);
      requestAnimationFrame(() => dialog.current?.querySelector<HTMLAnchorElement>(
        'a[data-media="' + kind + '"]',
      )?.focus());
    } catch {
      if (!abort.signal.aborted) setMessage(copy.exportFailed);
    } finally {
      if (!abort.signal.aborted) {
        exportController.current = null;
        setBusy(null);
      }
    }
  }

  const processing = busy === 'mp4' && progress !== null
    ? copy.encoding + ' ' + Math.floor(progress * 100) + '%'
    : busy ? copy.encoding : '';
  const previewLabel = report
    ? [
      metricLabel(state),
      report.primary.name + ' ' + formatShare(report.primary.share, state.locale),
      ...(report.comparison ? [report.comparison.name + ' ' + formatShare(report.comparison.share, state.locale)] : []),
      state.year,
      report.source,
    ].join(' · ')
    : copy.preview;

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <div className={styles.panel}>
        <div className={styles.heading}>
          <h2 id={titleId}>{copy.title}</h2>
          <button className={styles.close} type="button" onClick={close} aria-label={copy.close}>×</button>
        </div>
        <div className={styles.grid}>
          <div className={styles.preview} aria-busy={!report && !message}>
            <canvas
              ref={canvas}
              width={270}
              height={480}
              role="img"
              aria-label={previewLabel}
              hidden={!report}
            />
            {!report && <span>{message || copy.loading}</span>}
          </div>
          <div className={styles.actions}>
            <div className={styles.formats}>
              {(['png', 'mp4'] as const).map((kind) => {
                const asset = media[kind];
                return (
                  <div className={styles.format} key={kind}>
                    {asset ? (
                      <a className={styles.action} href={asset.url} download={asset.file.name} data-media={kind}>
                        {kind === 'png' ? copy.downloadPng : copy.downloadMp4}<span aria-hidden="true">↓</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        className={styles.action}
                        disabled={!report || busy !== null}
                        onClick={() => { void createFile(kind); }}
                      >
                        {kind === 'png' ? copy.createPng : copy.createMp4}<span aria-hidden="true">↗</span>
                      </button>
                    )}
                    {asset && typeof navigator.canShare === 'function' && navigator.canShare({ files: [asset.file] }) && (
                      <button type="button" className={styles.textButton} onClick={() => void share({ files: [asset.file] })}>
                        {copy.shareFile}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className={styles.link}>
              <label htmlFor={titleId + '-url'}>{copy.link}</label>
              <input id={titleId + '-url'} type="url" value={link} readOnly />
              <div className={styles.linkActions}>
                <button type="button" className={styles.textButton} onClick={() => void copyLink()}>{copy.copy}</button>
                {typeof navigator.share === 'function' && (
                  <button type="button" className={styles.textButton} onClick={() => void share({ url: link, title: 'Disparity' })}>
                    {copy.share}
                  </button>
                )}
              </div>
            </div>
            <p className={styles.status} role="status" aria-live="polite">{processing || message}</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}

const labels: Record<Locale, Record<
  'share' | 'title' | 'close' | 'preview' | 'loading' | 'unavailable' | 'createPng' |
  'createMp4' | 'downloadPng' | 'downloadMp4' | 'link' | 'copy' | 'copied' |
  'selected' | 'encoding' | 'pngReady' | 'mp4Ready' | 'exportFailed' | 'shareFile' | 'fileShareFailed',
  string
>> = {
  en: {
    share: 'Share',
    title: 'Share this view',
    close: 'Close sharing',
    preview: 'Preview of the vertical card',
    loading: 'Loading preview…',
    unavailable: 'This view is unavailable.',
    createPng: 'Create PNG',
    createMp4: 'Create MP4',
    downloadPng: 'Download PNG',
    downloadMp4: 'Download MP4',
    link: 'Link to this view',
    copy: 'Copy link',
    copied: 'Link copied.',
    selected: 'Link selected. Copy it from the field.',
    encoding: 'Preparing export…',
    pngReady: 'Your card is ready.',
    mp4Ready: 'Your video is ready.',
    exportFailed: 'Export failed. Try again.',
    shareFile: 'Share file',
    fileShareFailed: 'Could not share this file. You can still download it.',
  },
  it: {
    share: 'Condividi',
    title: 'Condividi questa vista',
    close: 'Chiudi condivisione',
    preview: 'Anteprima della card verticale',
    loading: 'Caricamento anteprima…',
    unavailable: 'Questa vista non è disponibile.',
    createPng: 'Crea PNG',
    createMp4: 'Crea MP4',
    downloadPng: 'Scarica PNG',
    downloadMp4: 'Scarica MP4',
    link: 'Link a questa vista',
    copy: 'Copia link',
    copied: 'Link copiato.',
    selected: 'Link selezionato. Copialo dal campo.',
    encoding: 'Preparazione export…',
    pngReady: 'La card è pronta.',
    mp4Ready: 'Il video è pronto.',
    exportFailed: 'Export non riuscito. Riprova.',
    shareFile: 'Condividi file',
    fileShareFailed: 'Impossibile condividere il file. Puoi scaricarlo.',
  },
};
