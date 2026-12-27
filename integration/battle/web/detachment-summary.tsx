import { InlineKeywordText } from '@/keyword-help/InlineKeywordText';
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
    <section
      aria-label="Detachment summaries"
      className="surface-card flex min-w-0 flex-col gap-3 p-3"
      data-testid="roster-detachment-summaries"
    >
      {detachments.map((detachment) => (
        <div key={detachment.id || detachment.slug} className="flex min-w-0 flex-col gap-1">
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
    </section>
  );
}
