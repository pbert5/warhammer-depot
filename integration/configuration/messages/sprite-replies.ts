import { shuffleMessages } from './shuffle';
import { spriteIdentity } from './sprite-identity';

// Each voice loads independently on first use. Pausing, changing costumes and
// rotating between actors must not restart a character's shuffle.
const voices = import.meta.glob<string>('./sprites/*.txt', { import: 'default', query: '?raw' });

export function createSpriteReplies() {
  const decks = new Map<string, string[]>();
  return async (assetId: string) => {
    const voice = spriteIdentity(assetId);
    const load = voices[`./sprites/${voice}.txt`];
    if (!load) return;
    let deck = decks.get(voice);
    if (!deck?.length) {
      const source = await load();
      // Two quick taps can be waiting for the same first download.
      deck = decks.get(voice);
      if (!deck?.length) {
        deck = shuffleMessages(source.trim().split(/\r?\n/));
        decks.set(voice, deck);
      }
    }
    return deck.pop();
  };
}
