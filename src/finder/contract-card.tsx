import { useId, type ReactNode } from 'react';
import { formatCivilDateFa } from '../domain/calendar.ts';
import { Icon } from '../ui/icon.tsx';
import { KeyValueList } from '../ui/key-value.tsx';
import { StatusBadge } from '../ui/status.tsx';

export interface ContractParty {
  readonly role: 'SIRE_OWNER' | 'DAM_OWNER';
  readonly nameFa: string;
  readonly animalFa: string;
  readonly confirmedAt: Date | null;
  readonly isViewer: boolean;
}

/** Which dictionary key a contract shows: its own state, or whose confirmation it waits for. */
export function contractBadgeKey(status: string, parties: readonly ContractParty[]): string {
  if (status !== 'DRAFTING') return status;
  return parties.some((party) => party.isViewer && party.confirmedAt !== null) ? 'AWAITING_COUNTERPARTY' : 'CONTRACT_DRAFTING';
}

/**
 * DS *ContractCard* (`.hz-contract`, CMPA1-053): title and state, one tile for
 * each party saying whether they confirmed this version, the key terms, then
 * the text and the actions as children. Confirmation is a fact line on the
 * tile, never a badge, so it is always plain who is holding the contract.
 */
export function ContractCard({
  title,
  subtitle,
  status,
  parties,
  terms,
  children,
}: {
  title: string;
  subtitle: string;
  status: string;
  parties: readonly ContractParty[];
  terms: ReadonlyArray<{ key: string; value: ReactNode }>;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <article className="hz-contract" aria-labelledby={id} data-testid="finder-contract">
      <div className="hz-contract__head">
        <div className="min-w-0">
          <h2 className="hz-contract__title" id={id}>
            <Icon name="handshake" size="sm" />
            {title}
          </h2>
          <p className="hz-contract__sub">{subtitle}</p>
        </div>
        <span data-testid="finder-contract-state">
          <StatusBadge status={contractBadgeKey(status, parties)} />
        </span>
      </div>
      <div className="hz-contract__parties">
        {parties.map((party) => (
          <div
            key={party.role}
            className={['hz-party', party.isViewer ? 'hz-party--you' : '', party.confirmedAt ? 'hz-party--confirmed' : ''].join(' ').trim()}
            data-testid={'contract-party-' + party.role}
          >
            <span className="hz-party__role">{(party.role === 'SIRE_OWNER' ? 'صاحب نر' : 'صاحب ماده') + (party.isViewer ? ' (شما)' : '')}</span>
            <span className="hz-party__name">{party.nameFa}</span>
            <span className="hz-party__animal">{party.animalFa}</span>
            <span className="hz-party__state">
              <Icon name={party.confirmedAt ? 'check' : 'clock'} size="xs" />
              {party.confirmedAt ? 'تأیید کرد، ' + formatCivilDateFa(party.confirmedAt) : 'هنوز تأیید نکرده'}
            </span>
          </div>
        ))}
      </div>
      <KeyValueList rows={terms} />
      {children}
    </article>
  );
}
