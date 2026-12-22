'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ICON_PATHS } from './icon-paths.ts';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared overlay behaviour for Modal, Drawer and Bottom Sheet.
 *
 * One implementation covers all three because they differ only in placement:
 * focus moves in on open (to `initialFocusRef`, else the first field of the
 * body, else the first control), Tab cycles inside, Escape and the scrim close
 * unless the overlay is `busy`, and focus returns to whatever opened it.
 */
function useOverlay(open: boolean, onClose: () => void, busy: boolean, initialFocusRef?: RefObject<HTMLElement | null>) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!open) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        if (!busy) onClose();
        return;
      }
      if (event.key !== 'Tab' || panelRef.current === null) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [open, onClose, busy],
  );

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const body = panel?.querySelector<HTMLElement>('[data-overlay-body]');
    const target =
      initialFocusRef?.current ??
      body?.querySelector<HTMLElement>('input:checked, input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])') ??
      panel?.querySelector<HTMLElement>(FOCUSABLE) ??
      panel;
    target?.focus();
    document.addEventListener('keydown', onKeyDown, true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      restoreRef.current?.focus();
    };
    // initialFocusRef is a ref: reading it on open is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onKeyDown]);

  return panelRef;
}

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** One quiet line under the title (DS `__sub`). */
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** While an action runs: Escape and the scrim do nothing, the close button is disabled. */
  busy?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Accessible name of the close button (default «بستن»). */
  closeLabel?: string;
  testId?: string;
}

const CloseButton = ({ onClose, label, disabled }: { onClose: () => void; label: string; disabled: boolean }) => (
  <button type="button" className="hz-icon-btn" aria-label={label} onClick={onClose} disabled={disabled}>
    <svg className="hz-icon hz-icon--md" viewBox="0 0 256 256" aria-hidden="true" focusable="false">
      <path d={ICON_PATHS.x.regular} />
    </svg>
  </button>
);

/**
 * Modal — DS *Modal*: scrim + a centring layer + `.hz-modal` (head, body,
 * foot), named by its title (`aria-labelledby`). Enter: fade and scale from
 * 0.98 (bundle), off under reduced motion.
 */
export function Modal({ open, onClose, title, subtitle, children, footer, busy = false, initialFocusRef, closeLabel = 'بستن', testId = 'modal' }: OverlayProps) {
  const panelRef = useOverlay(open, onClose, busy, initialFocusRef);
  const id = useId();
  if (!open) return null;
  return (
    <div data-testid={testId + '-root'}>
      <div className="hz-scrim" onClick={busy ? undefined : onClose} aria-hidden="true" />
      <div className="hz-modal-layer">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={id + '-t'}
          aria-describedby={subtitle ? id + '-s' : undefined}
          aria-busy={busy || undefined}
          tabIndex={-1}
          data-testid={testId}
          className="hz-modal outline-none"
        >
          <div className="hz-modal__head">
            <div className="min-w-0">
              <h2 className="hz-modal__title" id={id + '-t'}>
                {title}
              </h2>
              {subtitle ? (
                <span className="hz-sheet__sub" id={id + '-s'}>
                  {subtitle}
                </span>
              ) : null}
            </div>
            <CloseButton onClose={onClose} label={closeLabel} disabled={busy} />
          </div>
          <div className="hz-modal__body" data-overlay-body>
            {children}
          </div>
          {footer ? <div className="hz-modal__foot">{footer}</div> : null}
        </div>
      </div>
    </div>
  );
}

/**
 * Side panel — DS *Drawer*. `side="end"` (default, left in RTL) for details
 * and filters; `side="start"` for navigation. Full width below 768 unless
 * `fullOnMobile` is false.
 */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  busy = false,
  initialFocusRef,
  closeLabel = 'بستن',
  side = 'end',
  fullOnMobile = true,
  testId = 'drawer',
}: OverlayProps & { side?: 'start' | 'end'; fullOnMobile?: boolean }) {
  const panelRef = useOverlay(open, onClose, busy, initialFocusRef);
  const id = useId();
  if (!open) return null;
  return (
    <div data-testid={testId + '-root'}>
      <div className="hz-scrim" onClick={busy ? undefined : onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id + '-t'}
        aria-busy={busy || undefined}
        tabIndex={-1}
        data-testid={testId}
        className={['hz-drawer', side === 'start' ? 'hz-drawer--start' : '', fullOnMobile ? 'hz-drawer--full-mobile' : '', 'outline-none'].filter(Boolean).join(' ')}
      >
        <div className="hz-drawer__head">
          <div className="min-w-0">
            <h2 className="hz-drawer__title" id={id + '-t'}>
              {title}
            </h2>
            {subtitle ? <span className="hz-sheet__sub">{subtitle}</span> : null}
          </div>
          <CloseButton onClose={onClose} label={closeLabel} disabled={busy} />
        </div>
        <div className="hz-drawer__body" data-overlay-body>
          {children}
        </div>
        {footer ? <div className="hz-drawer__foot">{footer}</div> : null}
      </div>
    </div>
  );
}

/**
 * Mobile sheet — DS *BottomSheet*: same semantics as the modal, pinned to the
 * bottom edge. A downward swipe on the handle closes it (CMPA1-029); focus
 * starts on the chosen option when there is one.
 */
export function BottomSheet({ open, onClose, title, subtitle, children, footer, busy = false, initialFocusRef, closeLabel = 'بستن', testId = 'bottom-sheet' }: OverlayProps) {
  const panelRef = useOverlay(open, onClose, busy, initialFocusRef);
  const id = useId();
  const startY = useRef<number | null>(null);
  if (!open) return null;
  return (
    <div data-testid={testId + '-root'}>
      <div className="hz-scrim" onClick={busy ? undefined : onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id + '-t'}
        aria-describedby={subtitle ? id + '-s' : undefined}
        aria-busy={busy || undefined}
        tabIndex={-1}
        data-testid={testId}
        className="hz-sheet outline-none"
      >
        <div
          className="hz-sheet__handle"
          aria-hidden="true"
          onPointerDown={(event) => (startY.current = event.clientY)}
          onPointerUp={(event) => {
            if (startY.current !== null && event.clientY - startY.current > 60 && !busy) onClose();
            startY.current = null;
          }}
        />
        <div className="hz-sheet__head">
          <div className="min-w-0">
            <h2 className="hz-sheet__title" id={id + '-t'}>
              {title}
            </h2>
            {subtitle ? (
              <span className="hz-sheet__sub" id={id + '-s'}>
                {subtitle}
              </span>
            ) : null}
          </div>
          <CloseButton onClose={onClose} label={closeLabel} disabled={busy} />
        </div>
        <div className="hz-sheet__body" data-overlay-body>
          {children}
        </div>
        {footer ? <div className="hz-sheet__foot">{footer}</div> : null}
      </div>
    </div>
  );
}

/** True from 768px; false on the server and before hydration (the sheet is the safe default). */
function useWide(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)');
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
}

/**
 * DS *Overlay*: a Modal from 768, a BottomSheet below it — the same content
 * and semantics at every width (CMPB-075, CMPA1-028).
 */
export function Overlay(props: OverlayProps) {
  return useWide() ? <Modal {...props} /> : <BottomSheet {...props} />;
}

/**
 * A destructive or irreversible action behind a confirmation (CMPB-074): the
 * trigger opens an Overlay that states the consequence in one sentence, and
 * the named destructive button submits the same form the trigger belongs to.
 * Cancelling returns focus to the trigger; nothing is sent until confirmed.
 */
export function ConfirmAction({
  label,
  title,
  consequence,
  confirmLabel,
  formId,
  name,
  value,
  pending = false,
  disabled = false,
  testId,
}: {
  label: ReactNode;
  title: string;
  consequence: ReactNode;
  /** The destructive button names the action («لغو آگهی»), never just «تأیید». */
  confirmLabel: string;
  /** The form the confirm button submits (`form` attribute). */
  formId: string;
  /** Sent with the confirm button, like a named submit button (`name=value`). */
  name?: string;
  value?: string;
  pending?: boolean;
  disabled?: boolean;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const wasPending = useRef(false);
  useEffect(() => {
    // Close once the action has run (pending went true → false).
    if (wasPending.current && !pending) setOpen(false);
    wasPending.current = pending;
  }, [pending]);
  return (
    <>
      <button
        type="button"
        className="hz-btn hz-btn--destructive-outline"
        disabled={disabled || pending}
        onClick={() => {
          // A required field left empty is pointed out first, on the page, not behind the dialog.
          const form = document.getElementById(formId);
          if (form instanceof HTMLFormElement && !form.reportValidity()) return;
          setOpen(true);
        }}
        data-testid={testId}
      >
        {label}
      </button>
      <Overlay
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        busy={pending}
        testId={testId ? testId + '-confirm-dialog' : 'confirm-dialog'}
        footer={
          <>
            <button type="button" className="hz-btn hz-btn--secondary" onClick={() => setOpen(false)} disabled={pending}>
              انصراف
            </button>
            <button
              type="submit"
              form={formId}
              name={name}
              value={value}
              className="hz-btn hz-btn--destructive"
              aria-busy={pending || undefined}
              disabled={pending}
              data-testid={testId ? testId + '-confirm' : undefined}
            >
              {pending ? <span className="hz-spinner" aria-hidden="true" /> : null}
              {confirmLabel}
            </button>
          </>
        }
      >
        <p className="hz-body">{consequence}</p>
      </Overlay>
    </>
  );
}
