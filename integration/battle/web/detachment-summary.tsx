import { LinkedRules as InlineKeywordText } from './roster-rule-definitions';
import type { depot } from '@depot/core';
import { Link } from '@/lib/navigation';
import { useUnitView } from '@/unit-art/unit-view';
import { describeDetachment } from './detachment-summaries/catalogue';

export function DetachmentSummary({ detachment }: { detachment: depot.Detachment }) {
  return (
    <p className="break-words text-sm leading-relaxed text-body" data-testid="detachment-summary">
      <InlineKeywordText plain html={describeDetachment(detachment).join(' ')} />
    </p>
  );
}

export function RosterDetachmentSummaries({ detachments, factionSlug }: {
  detachments: depot.Detachment[];
  factionSlug?: string;
}) {
  const { showDetachmentSummaries } = useUnitView();
  if (!showDetachmentSummaries || detachments.length === 0) return null;

  return (
    <details
      className="surface-card min-w-0"
      data-testid="roster-detachment-summaries"
    >
      <summary className="focus-ring-primary min-h-11 cursor-pointer rounded-sm px-3 py-3 text-sm font-semibold text-foreground">
        Detachment summaries
      </summary>
      {detachments.map((detachment) => (
        <div key={detachment.id || detachment.slug} className="flex min-w-0 flex-col gap-1 px-3 pb-3">
          <h2 className="break-words text-sm font-semibold text-foreground">
            {factionSlug ? (
              <Link
                to={`/faction/${factionSlug}/detachment/${detachment.slug}`}
                className="focus-ring-primary rounded-sm underline underline-offset-2 hover:text-accent"
                target="_blank"
                rel="noopener"
              >
                {detachment.name}
                <span className="sr-only"> rules (opens in new tab)</span>
              </Link>
            ) : detachment.name}
          </h2>
          <DetachmentSummary detachment={detachment} />
        </div>
      ))}
    </details>
  );
}
