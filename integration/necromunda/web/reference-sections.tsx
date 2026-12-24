import { useSearchParams } from 'react-router-dom';
import type { Ref } from 'react';

export function useReferenceSection<T extends string>(sections: readonly T[]) {
  const [params, navigate] = useSearchParams();
  const slug = params.get('section') ?? (params.get('game') === 'gorkamunda' ? 'gorkamunda' : '');
  const key = (label: string) => label.toLowerCase().replaceAll(' ', '-');
  const section = sections.find((name) => key(name) === slug) ?? sections[0];
  function setSection(next: T) {
    if (section === next) return;
    const search = new URLSearchParams(params);
    if (search.get('game') === 'gorkamunda') search.delete('game');
    if (next === sections[0]) search.delete('section');
    else search.set('section', key(next));
    navigate(search, { preventScrollReset: true });
  }
  function navigation(stockTab?: Ref<HTMLButtonElement>) {
    return (
      <nav
        aria-label="Reference sections"
        className="flex flex-wrap gap-1 border-b border-border-subtle pb-2"
      >
        {sections.map((name) => (
          <button
            key={name}
            type="button"
            ref={name === 'Trading Post' ? stockTab : undefined}
            aria-current={section === name ? 'page' : undefined}
            className={
              'focus-ring-primary min-h-10 cursor-pointer rounded-sm px-3 text-sm font-semibold ' +
              (section === name ? 'bg-surface-muted text-accent' : 'text-body hover:text-accent')
            }
            onClick={() => setSection(name)}
          >
            {name}
          </button>
        ))}
      </nav>
    );
  }
  return { section, setSection, navigation };
}
