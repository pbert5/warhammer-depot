import type { depot } from '@depot/core';
import aeldariAndAllies from './aeldari-and-allies.json';
import chaos from './chaos.json';
import imperium from './imperium.json';
import orksKnightsAndOthers from './orks-knights-and-others.json';
import spaceMarines from './space-marines.json';
import tyranidsAndOthers from './tyranids-and-others.json';

const groups: Record<string, string[]>[] = [
  aeldariAndAllies, chaos, imperium, orksKnightsAndOthers, spaceMarines, tyranidsAndOthers
];

export const summaryEntries = groups.flatMap((group) => Object.entries(group));
const summaries = new Map(summaryEntries);

export function describeDetachment(
  detachment: Pick<depot.Detachment, 'id' | 'abilities' | 'forceDisposition'>
): readonly string[] {
  const summary = summaries.get(detachment.id);
  if (summary) return summary;

  const firstAbility = detachment.abilities?.[0]?.name?.trim().replace(/[.!?]+$/, '');
  const disposition = detachment.forceDisposition?.trim().replace(/[.!?]+$/, '');
  return [
    firstAbility
      ? `The first listed detachment ability is ${firstAbility}.`
      : 'The catalogue has no ability text for this detachment.',
    disposition
      ? `Its listed Force Disposition is ${disposition}.`
      : 'Check the available detachment rules for details.'
  ];
}
