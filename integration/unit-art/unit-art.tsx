const portraits = import.meta.glob<string>('./*/*.{jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});

type Props = {
  sheet: { factionSlug: string; slug: string };
  detail?: boolean;
};

export default function UnitArt({ sheet, detail }: Props) {
  const path = `./${sheet.factionSlug}/${sheet.slug}`;
  const src = portraits[`${path}.webp`] ?? portraits[`${path}.jpg`];
  if (!src) return null;

  return (
    <img
      key={src}
      src={src}
      alt=""
      width={detail ? 144 : 76}
      height={detail ? 144 : 76}
      loading={detail ? 'eager' : 'lazy'}
      decoding="async"
      className={detail
        ? 'float-left mr-4 mb-2 size-28 rounded-md bg-white object-contain sm:size-36'
        : 'size-[76px] shrink-0 rounded-md bg-white object-contain'}
      onError={(event) => { event.currentTarget.hidden = true; }}
    />
  );
}
