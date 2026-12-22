// This index is loaded on the first enlargement, never while scrolling a list.
const photos = import.meta.glob<string>('./large/*/*.{jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});

export const previewFor = (path: string) =>
  photos[`./large/${path}.webp`] ?? photos[`./large/${path}.jpg`];
