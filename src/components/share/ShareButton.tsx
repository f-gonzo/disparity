'use client';

import Icon from '@/components/Icon';
import { useEffect, useId, useRef, useState } from 'react';
import { createReportId, type AtlasTopic, type Locale, type ReportState } from '@/lib/contracts';
import { trackAnalytics } from "@/lib/analytics";
import { useTranslations } from '@/components/LanguageMessages';
import { translateCopy } from '@/lib/translate';
import { artworkDataRevision } from '@/lib/share-version';
import type { Artwork } from '@/lib/share-artwork';
import { ARTWORK_FORMATS, ARTWORK_STYLES, drawArtwork, VIDEO_SECONDS, type ArtworkFormat, type ArtworkPicture, type ArtworkStyle } from '@/lib/share-story';
import styles from './share.module.css';

type ExportKind = ArtworkFormat | 'motion';
type Variant = `${ArtworkStyle}-${ExportKind}`;
type MediaFile = { file: File; url: string };
type Target = { id: string; path: string; locale: Locale };

type ShareProps = { disabled?: boolean; label?: string; compact?: boolean; onOpen?: () => void } & ({ state: ReportState; topic?: AtlasTopic } | { target: Target });

export default function ShareButton(props: ShareProps) {
  const [selected, setSelected] = useState<Target | null>(null);
  const id = 'state' in props ? createReportId(props.state, props.topic) : props.target.id;
  const target = 'state' in props ? { id, path: '/s/' + id, locale: props.state.locale } : props.target;
  const copy = translateCopy(useTranslations(target.locale), labels.en, labels.it);

  return (
    <>
      <button className={styles.trigger} data-compact={props.compact || undefined} type="button" disabled={props.disabled} aria-haspopup="dialog" onClick={() => { props.onOpen?.(); setSelected(target); }}>
        <span>{props.label ?? copy.share}</span><Icon name="arrow-up-right" />
      </button>
      {selected && <ShareDialog key={selected.id} target={selected} contentType={'state' in props ? "atlas" : "editorial"} close={() => setSelected(null)} />}
    </>
  );
}

const kinds = ['story', 'poster', 'wide', 'motion'] as const;
const ratios = { story: '9:16', poster: '4:5', wide: '1.91:1', motion: '9:16 · 15s' } as const;

function ShareDialog({ target, contentType, close }: { target: Target; contentType: "atlas" | "editorial"; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const exportController = useRef<AbortController | null>(null);
  const assetUrls = useRef(new Set<string>());
  const titleId = useId();
  const { id, path, locale } = target;
  const t = useTranslations(locale);
  const copy = translateCopy(t, labels.en, labels.it);
  const link = new URL(path, document.documentElement.dataset.siteOrigin ?? window.location.origin).href;
  const [ready, setReady] = useState<{ art: Artwork; picture?: ArtworkPicture } | null>(null);
  const [kind, setKind] = useState<ExportKind>('story');
  const [artStyle, setArtStyle] = useState<ArtworkStyle>('field');
  const [replay, setReplay] = useState(0);
  const [media, setMedia] = useState<Partial<Record<Variant, MediaFile>>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  const layout = kind === 'motion' ? 'story' : kind;
  const dimensions = ARTWORK_FORMATS[layout];
  const previewWidth = layout === 'wide' ? 600 : 432;
  const previewHeight = Math.round(previewWidth / dimensions.width * dimensions.height);
  const variant = `${artStyle}-${kind}` as const;
  const asset = media[variant];
  const templates = ARTWORK_STYLES.filter(option => option === 'field' || (option === 'map' ? ready?.art.map : ready?.art.counts));
  const fileType = kind === 'motion' ? 'MP4' : 'PNG';

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const abort = new AbortController();
    const urls = assetUrls.current;

    async function load() {
      try {
        const response = await fetch('/api/share/' + encodeURIComponent(id) + '?art=' + artworkDataRevision, { signal: abort.signal });
        if (!response.ok) throw new Error('Share report is unavailable.');
        const art: Artwork = await response.json();
        const { loadArtwork } = await import('@/lib/share-browser');
        const picture = await loadArtwork(art);
        if (!abort.signal.aborted) setReady({ art, picture });
      } catch {
        if (!abort.signal.aborted) setMessage(copy.unavailable);
      }
    }
    void load();

    return () => {
      abort.abort();
      exportController.current?.abort();
      exportController.current = null;
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
      if (element?.open) element.close();
    };
  }, [copy.unavailable, id]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!ready || !element || !context) return;
    if (kind !== 'motion' || (!replay && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      drawArtwork(context, element.width, element.height, ready.art, layout, ready.picture, VIDEO_SECONDS, artStyle, kind === 'motion');
      return;
    }

    const started = performance.now();
    let frame = requestAnimationFrame(animate);
    function animate(now: number) {
      if (!element || !context || !ready) return;
      const seconds = Math.min(VIDEO_SECONDS, (now - started) / 1000);
      drawArtwork(context, element.width, element.height, ready.art, 'story', ready.picture, seconds, artStyle, true);
      if (seconds < VIDEO_SECONDS) frame = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(frame);
  }, [ready, kind, layout, replay, artStyle]);

  async function copyText(text: string, quote = false) {
    try {
      await navigator.clipboard.writeText(text);
      trackAnalytics("share", { method: quote ? "copy_quote" : "copy_link", content_type: contentType });
      setMessage(quote ? copy.quoteCopied : copy.copied);
    } catch {
      if (quote) {
        const details = dialog.current?.querySelector('details');
        if (details) details.open = true;
      }
      const field = dialog.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(quote ? 'textarea' : 'input');
      field?.focus();
      field?.select();
      setMessage(copy.selected);
    }
  }

  async function share(items: ShareData) {
    try {
      await navigator.share(items);
      trackAnalytics("share", { method: items.files ? "native_file" : "native_link", content_type: contentType });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (items.url) await copyText(link);
      else setMessage(copy.fileShareFailed);
    }
  }

  async function createFile() {
    if (!ready || exportController.current) return;
    const abort = new AbortController();
    exportController.current = abort;
    setMessage('');
    setProgress(null);
    setBusy(true);

    try {
      const { makePng, makeVideo } = await import('@/lib/share-browser');
      const content = kind === 'motion'
        ? await makeVideo(ready.art, ready.picture, artStyle, id, abort.signal, setProgress)
        : await makePng(ready.art, kind, artStyle, ready.picture);
      abort.signal.throwIfAborted();
      const file = new File([content], 'disparity-' + id + '-' + variant + '.' + fileType.toLowerCase(), {
        type: kind === 'motion' ? 'video/mp4' : 'image/png',
      });
      const url = URL.createObjectURL(file);
      assetUrls.current.add(url);
      setMedia(previous => ({ ...previous, [variant]: { file, url } }));
      setMessage(copy.ready);
      requestAnimationFrame(() => dialog.current?.querySelector<HTMLAnchorElement>('a[download]')?.focus());
    } catch {
      if (!abort.signal.aborted) setMessage(copy.exportFailed);
    } finally {
      if (!abort.signal.aborted) {
        exportController.current = null;
        setBusy(false);
      }
    }
  }

  const status = busy ? copy.encoding + (progress === null ? '' : ' ' + Math.floor(progress * 100) + '%') : message;
  const callToAction = t("Share Disparity", "Condividi Disparity");
  const quote = ready ? ready.art.quote + '\n' + ready.art.source + '\n' + callToAction + ' · ' + link : '';

  function dismiss() {
    dialog.current?.close();
    close();
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className={styles.panel}>
        <div className={styles.heading}>
          <h2 id={titleId}>{copy.title}</h2>
          <button className={styles.close} type="button" onClick={dismiss} aria-label={copy.close}><Icon name="close" /></button>
        </div>
        <div className={styles.grid}>
          <div className={styles.preview} data-layout={layout} aria-busy={!ready && !message}>
            <canvas ref={canvas} width={previewWidth} height={previewHeight} role="img"
              aria-label={ready?.art.quote ?? copy.preview} hidden={!ready} />
            {!ready && <span>{message || copy.loading}</span>}
          </div>
          <div className={styles.actions}>
            <div className={styles.styleGroup} role="group" aria-label={copy.design}>
              <p>{copy.design}</p>
              <div className={styles.styleOptions}>
                {templates.map(option => (
                  <button key={option} type="button" data-style={option} aria-pressed={artStyle === option} disabled={busy}
                    onClick={() => { setArtStyle(option); setReplay(0); setMessage(''); }}>
                    <i aria-hidden="true" />{option === 'field' && ready?.art.series ? copy.topicChart : copy[option]}
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.formats} role="group" aria-label={copy.format}>
              {kinds.map(option => (
                <button key={option} type="button" aria-pressed={kind === option} disabled={busy} onClick={() => {
                  setKind(option);
                  setReplay(0);
                  setMessage('');
                }}>
                  <strong>{copy[option]}</strong><small>{option === 'motion' ? t('9:16 · 15s', '9:16 · 15 s') : ratios[option]}</small>
                </button>
              ))}
            </div>
            <div className={styles.output}>
              {asset ? (
                <a className={styles.action} href={asset.url} download={asset.file.name}>{copy.download} {fileType}<Icon name="arrow-down" /></a>
              ) : (
                <button type="button" className={styles.action} disabled={!ready || busy} onClick={() => void createFile()}>
                  {copy.create} {fileType}<Icon name="arrow-down" />
                </button>
              )}
              {kind === 'motion' && ready && <button type="button" className={styles.textButton} onClick={() => setReplay(value => value + 1)}>{copy.replay} <Icon name="replay" /></button>}
              {asset && typeof navigator.canShare === 'function' && navigator.canShare({ files: [asset.file] }) && (
                <button type="button" className={styles.textButton} onClick={() => void share({ files: [asset.file] })}>{copy.shareFile}</button>
              )}
            </div>
            <div className={styles.link}>
              <label htmlFor={titleId + '-url'}>{copy.link}</label>
              <input id={titleId + '-url'} type="url" value={link} readOnly />
              <div className={styles.linkActions}>
                <button type="button" className={styles.textButton} onClick={() => void copyText(link)}>{copy.copy}</button>
                {ready && <button type="button" className={styles.textButton} onClick={() => void copyText(quote, true)}>{copy.copyQuote}</button>}
                {typeof navigator.share === 'function' && (
                  <button type="button" className={styles.textButton} onClick={() => void share({ url: link, title: 'Disparity', text: ready ? ready.art.quote + '\n' + callToAction : undefined })}>
                    {copy.share} <Icon name="arrow-up-right" />
                  </button>
                )}
              </div>
            </div>
            {ready && (
              <details className={styles.quote}>
                <summary>{copy.quote}</summary>
                <textarea aria-label={copy.quote} readOnly value={quote} rows={4} />
              </details>
            )}
            <p className={styles.status} role="status">{status}</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}

const labels = {
  en: {
    share: 'Share', title: 'Share this view', close: 'Close sharing', preview: 'Share artwork preview',
    design: 'Design', field: 'Population grid', map: 'Wealth map', crowd: 'Crowd zoom', topicChart: 'Data graphic',
    loading: 'Loading preview…', unavailable: 'This view is unavailable.', format: 'Export format',
    story: 'Story', poster: 'Feed poster', wide: 'Wide card', motion: 'Motion',
    create: 'Create', download: 'Download', link: 'Link to this view', copy: 'Copy link',
    copyQuote: 'Copy caption', quote: 'Caption', copied: 'Link copied.', quoteCopied: 'Caption copied.',
    selected: 'Text selected. Copy it from the field.', encoding: 'Preparing export…', ready: 'Your export is ready.',
    exportFailed: 'Export failed. Try again.', shareFile: 'Share file', fileShareFailed: 'Could not share this file. You can still download it.',
    replay: 'Replay preview',
  },
  it: {
    share: 'Condividi', title: 'Condividi questa vista', close: 'Chiudi condivisione', preview: 'Anteprima del contenuto',
    design: 'Stile', field: 'Griglia dei gruppi', map: 'Mappa della ricchezza', crowd: 'Zoom sulla folla', topicChart: 'Grafico dei dati',
    loading: 'Caricamento anteprima…', unavailable: 'Questa vista non è disponibile.', format: 'Formato di esportazione',
    story: 'Story', poster: 'Poster per il feed', wide: 'Card orizzontale', motion: 'Video',
    create: 'Crea', download: 'Scarica', link: 'Link a questa vista', copy: 'Copia link',
    copyQuote: 'Copia didascalia', quote: 'Didascalia', copied: 'Link copiato.', quoteCopied: 'Didascalia copiata.',
    selected: 'Testo selezionato. Copialo dal campo.', encoding: 'Preparazione export…', ready: 'Il file è pronto.',
    exportFailed: 'Export non riuscito. Riprova.', shareFile: 'Condividi file', fileShareFailed: 'Impossibile condividere il file. Puoi scaricarlo.',
    replay: 'Riproduci anteprima',
  },
} satisfies Record<'en' | 'it', Record<string, string>>;
