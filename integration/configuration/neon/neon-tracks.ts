const nekomimi = new URL('./tracks/nekomimi.mp3', import.meta.url).href;

export type Soundtrack = {
  id: string;
  name: string;
  path: string;
  startTime?: number;
  crossingStartTime?: number;
};

export const neonTracks: readonly Soundtrack[] = [
  {
    id: 'nyancat',
    name: 'Nyan Cat',
    path: new URL('./tracks/nyancat.mp3', import.meta.url).href,
    startTime: 12,
    crossingStartTime: 60
  },
  {
    id: 'nyancat-ex',
    name: 'Nyan Cat EX',
    path: new URL('./tracks/nyancat-ex.mp3', import.meta.url).href
  },
  {
    id: 'momocat',
    name: 'Nyan Cat Momo 10th',
    path: new URL('./tracks/momocat.mp3', import.meta.url).href
  },
  { id: 'nekomimi', name: 'Nekomimi Switch', path: nekomimi },
  { id: 'nekomimi-2', name: 'Nekomimi Switch (second upload)', path: nekomimi },
  {
    id: 'twintail',
    name: 'Kimi wa Twintail',
    path: new URL('./tracks/twintail.mp3', import.meta.url).href
  },
  { id: 'maroe', name: 'Maroe', path: new URL('./tracks/maroe.mp3', import.meta.url).href },
  { id: 'wow', name: 'Wonder of Wonder', path: new URL('./tracks/wow.mp3', import.meta.url).href },
  {
    id: 'sgk',
    name: 'Schrödingergaiger no Koneko',
    path: new URL('./tracks/sgk.mp3', import.meta.url).href
  },
  {
    id: 'uchu',
    name: 'Uchuu Dai Bakuhatsu',
    path: new URL('./tracks/uchu.mp3', import.meta.url).href
  }
];
