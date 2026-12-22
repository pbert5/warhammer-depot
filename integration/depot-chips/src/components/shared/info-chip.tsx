import { useId, useState, type ReactNode } from 'react';

import { Sheet, Tag } from '@/components/ui';
import { getPopupAnchor, type PopupAnchor } from '@/components/ui/drawer/popup-anchor';
import { cx } from '@/utils/cx';

interface InfoChipProps {
  title: string;
  details: ReactNode;
  subtitle?: ReactNode;
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md';
  className?: string;
  tagClassName?: string;
  children?: ReactNode;
  interactive?: boolean;
  'data-testid'?: string;
}

/** A compact tag that reveals supporting information only when requested. */
const InfoChip: React.FC<InfoChipProps> = ({
  title,
  details,
  subtitle,
  variant = 'default',
  size = 'sm',
  className,
  tagClassName,
  children,
  interactive = true,
  'data-testid': testId
}) => {
  // Keep the sheet mounted after its first opening for the close animation and focus restoration.
  const [open, setOpen] = useState<boolean | null>(null);
  const [anchor, setAnchor] = useState<PopupAnchor>();
  const id = useId();
  const label = children ?? title;

  if (!interactive) {
    return (
      <Tag
        variant={variant}
        size={size}
        className={cx(className, tagClassName)}
        data-testid={testId}
      >
        {label}
      </Tag>
    );
  }

  return (
    <div className="contents" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        aria-haspopup="dialog"
        className={cx(
          'group inline-flex rounded-xs border-0 bg-transparent p-0 text-left cursor-pointer',
          'focus-ring-primary',
          className
        )}
        data-testid={testId}
        onClick={(event) => {
          setAnchor(getPopupAnchor(event));
          setOpen(true);
        }}
      >
        <Tag variant={variant} size={size} className={cx('pointer-events-none', tagClassName)}>
          {label}
        </Tag>
      </button>
      {open !== null ? (
        <Sheet
          open={open}
          onClose={() => setOpen(false)}
          anchor={anchor}
          title={title}
          subtitle={subtitle}
          data-testid={testId ? `${testId}-sheet-${id}` : `info-chip-sheet-${id}`}
        >
          <div className="text-sm leading-relaxed text-body">{details}</div>
        </Sheet>
      ) : null}
    </div>
  );
};

export default InfoChip;
