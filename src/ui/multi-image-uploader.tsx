'use client';

import { startTransition, useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { Alert } from './alert.tsx';
import { Button } from './button.tsx';
import { TextField } from './field.tsx';
import { Icon } from './icon.tsx';
import { IconButton } from './icon-button.tsx';

interface UploadResult {
  readonly ok?: boolean;
  readonly message?: string;
}

interface Item {
  readonly key: number;
  readonly file: File;
  readonly preview: string;
  readonly alt: string;
  readonly status: 'ready' | 'uploading' | 'error';
  readonly error?: string;
}

const fa = (value: number) => value.toLocaleString('fa-IR');
const sizeFa = (bytes: number) =>
  bytes < 1024 * 1024
    ? fa(Math.max(1, Math.round(bytes / 1024))) + ' کیلوبایت'
    : (bytes / 1024 / 1024).toLocaleString('fa-IR', { maximumFractionDigits: 1 }) + ' مگابایت';

/**
 * DS *MultiFileUploader*, images: a drop zone, then one row per chosen file
 * with its own required description (CMPB-026).
 *
 * The files go up one after another through the same server action a single
 * upload used, so each is checked and stored on its own and the chosen order is
 * kept. A refused file stays in the list with its reason and can be sent again;
 * the ones already stored leave it and appear in the page's own list.
 */
export function MultiImageUploader({
  action,
  fields,
  fileName,
  altName,
  doneFa,
  maxBytes = 5 * 1024 * 1024,
  hint,
  testIds,
}: {
  action: (previous: UploadResult, form: FormData) => Promise<UploadResult>;
  /** Hidden values sent with every file (the record's id). */
  fields: Readonly<Record<string, string>>;
  fileName: string;
  altName: string;
  /** What was added, for the result line: «تصویر افزوده شد.» */
  doneFa: string;
  maxBytes?: number;
  hint?: string;
  testIds: { readonly form: string; readonly file: string; readonly alt: string; readonly submit: string; readonly result: string };
}) {
  const [items, setItems] = useState<readonly Item[]>([]);
  const [rejected, setRejected] = useState<readonly string[]>([]);
  const [added, setAdded] = useState(0);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const nextKey = useRef(0);
  const inputId = useId();

  // Object URLs live as long as the page unless they are given back.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const held = previews.current;
    return () => held.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const patch = (key: number, change: Partial<Item>) =>
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...change } : item)));
  const drop = (item: Item) => {
    URL.revokeObjectURL(item.preview);
    previews.current.delete(item.preview);
    setItems((list) => list.filter((other) => other.key !== item.key));
  };

  const choose = (files: FileList | null) => {
    const refused: string[] = [];
    const chosen: Item[] = [];
    for (const file of Array.from(files ?? [])) {
      if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
        refused.push('فایل ' + file.name + ' پذیرفته نشد؛ فقط تصویر JPG یا PNG بارگذاری کنید.');
      } else if (file.size > maxBytes) {
        refused.push('فایل ' + file.name + ' پذیرفته نشد؛ حجم آن از ' + sizeFa(maxBytes) + ' بیشتر است.');
      } else {
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        chosen.push({ key: nextKey.current++, file, preview, alt: '', status: 'ready' });
      }
    }
    setRejected(refused);
    setAdded(0);
    setItems((list) => [...list, ...chosen]);
  };

  const send = () => {
    setBusy(true);
    setAdded(0);
    startTransition(async () => {
      let done = 0;
      for (const item of items) {
        patch(item.key, { status: 'uploading', error: undefined });
        const form = new FormData();
        for (const [name, value] of Object.entries(fields)) form.set(name, value);
        form.set(fileName, item.file);
        form.set(altName, item.alt);
        const result = await action({}, form).catch((): UploadResult => ({ ok: false, message: 'بارگذاری نشد؛ دوباره تلاش کنید.' }));
        if (result.ok) {
          done += 1;
          drop(item);
        } else {
          patch(item.key, { status: 'error', error: result.message ?? 'بارگذاری نشد؛ دوباره تلاش کنید.' });
        }
      }
      setAdded(done);
      setBusy(false);
    });
  };

  const dragging = (active: boolean) => (event: DragEvent) => {
    event.preventDefault();
    setOver(active);
  };

  return (
    <form
      className="space-y-md"
      data-testid={testIds.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (items.length > 0 && !busy) send();
      }}
    >
      <div aria-live="polite">
        {added > 0 ? (
          <div data-testid={testIds.result}>
            <Alert tone="success" title={(added > 1 ? fa(added) + ' ' : '') + doneFa} />
          </div>
        ) : null}
      </div>
      <div
        className={['hz-dropzone', over ? 'hz-dropzone--over' : '', items.length > 0 ? 'hz-dropzone--compact' : '', rejected.length > 0 ? 'hz-dropzone--invalid' : '']
          .filter(Boolean)
          .join(' ')}
        onDragOver={dragging(true)}
        onDragLeave={dragging(false)}
        onDrop={(event) => {
          dragging(false)(event);
          if (!busy) choose(event.dataTransfer.files);
        }}
      >
        <span className="hz-dropzone__icon" aria-hidden="true">
          <Icon name="uploadSimple" size="md" />
        </span>
        {items.length === 0 ? <p className="hz-dropzone__title max-md:hidden">تصویرها را اینجا رها کنید</p> : null}
        <p className="hz-dropzone__hint">{(hint ? hint + ' ' : '') + 'JPG یا PNG، هر تصویر حداکثر ' + sizeFa(maxBytes) + '.'}</p>
        <input
          id={inputId}
          type="file"
          multiple
          accept="image/jpeg,image/png"
          className="hz-visually-hidden"
          disabled={busy}
          onChange={(event) => {
            choose(event.target.files);
            // The same file can be picked again after it was removed.
            event.target.value = '';
          }}
          data-testid={testIds.file}
        />
        <label htmlFor={inputId} className="hz-btn hz-btn--secondary">
          انتخاب از دستگاه
        </label>
      </div>
      {rejected.length > 0 ? (
        <div role="alert" className="space-y-2xs">
          {rejected.map((reason) => (
            <p key={reason} className="hz-field__error">
              {reason}
            </p>
          ))}
        </div>
      ) : null}

      {items.length > 0 ? (
        <>
          <ul className="hz-upload-list" aria-label="تصویرهای انتخاب‌شده">
            {items.map((item, index) => (
              <li key={item.key} className={item.status === 'error' ? 'hz-upload hz-upload--error' : 'hz-upload'}>
                <div className="hz-media hz-media--thumb-lg">
                  <img src={item.preview} alt="" width={64} height={64} />
                </div>
                <div className="hz-upload__body">
                  <div className="hz-upload__head">
                    <bdi className="hz-upload__name" dir="auto" title={item.file.name}>
                      {item.file.name}
                    </bdi>
                  </div>
                  <span className="hz-upload__meta">
                    {item.status === 'uploading' ? 'در حال بارگذاری…' : item.status === 'error' ? item.error : sizeFa(item.file.size)}
                  </span>
                </div>
                <div className="hz-upload__actions">
                  <IconButton icon="x" size="md" label={'برداشتن تصویر ' + fa(index + 1)} disabled={busy} onClick={() => drop(item)} />
                </div>
                <div className="hz-upload__alt">
                  <TextField
                    label={'متن جایگزین تصویر ' + fa(index + 1)}
                    required
                    value={item.alt}
                    disabled={busy}
                    hint="بنویسید در تصویر چه دیده می‌شود، مثلاً «ژرمن شپرد، نمای چهره»."
                    onChange={(event) => patch(item.key, { alt: event.target.value })}
                    data-testid={testIds.alt + (index === 0 ? '' : '-' + (index + 1))}
                  />
                </div>
              </li>
            ))}
          </ul>
          <Button
            type="submit"
            tone="secondary"
            loading={busy}
            loadingLabel="در حال بارگذاری…"
            disabled={busy || items.some((item) => item.alt.trim() === '')}
            data-testid={testIds.submit}
          >
            {items.length > 1 ? 'بارگذاری ' + fa(items.length) + ' تصویر' : 'بارگذاری تصویر'}
          </Button>
        </>
      ) : null}
    </form>
  );
}
