import type { ReactNode } from 'react';
import { cx } from './cx';
import { Icon } from './Icon';

export interface ListProps {
  children: ReactNode;
  /** Draw dividers between items. */
  divided?: boolean;
  className?: string;
}

/** MD3 list container. */
export function List({ children, divided = true, className }: ListProps) {
  return <ul className={cx('list', divided && 'border', className)}>{children}</ul>;
}

export interface ListItemProps {
  headline: ReactNode;
  supporting?: ReactNode;
  /** Leading Material Symbol name. */
  icon?: string;
  /** Tone class for the leading icon badge, e.g. `tone-mood`. */
  iconTone?: string;
  /** Trailing content: an icon, a value, a switch. */
  trailing?: ReactNode;
  /** Makes the whole row a button. */
  onClick?: () => void;
  /** Makes the whole row a link out of the app. Web pages open in a new tab, so the vault stays open here. */
  href?: string;
  ariaLabel?: string;
  /** Lets a reopened sheet put focus back on this row. */
  focusKey?: string;
}

/** MD3 list item: leading icon, headline + supporting text, trailing slot. */
export function ListItem({ headline, supporting, icon, iconTone, trailing, onClick, href, ariaLabel, focusKey }: ListItemProps) {
  const body = (
    <>
      {icon && (iconTone ? <span className={cx('icon-badge', iconTone)}><Icon name={icon} /></span> : <Icon name={icon} />)}
      <div className="max">
        <div className="headline">{headline}</div>
        {supporting && <div className="supporting">{supporting}</div>}
      </div>
      {trailing}
    </>
  );

  if (href) {
    const newTab = href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {};
    return <li><a className="list-action" href={href} aria-label={ariaLabel} {...newTab}>{body}</a></li>;
  }
  if (!onClick) return <li>{body}</li>;

  return (
    <li className="interactive">
      <button type="button" className="plain list-action" onClick={onClick} aria-label={ariaLabel} data-focus-key={focusKey}>
        {body}
      </button>
    </li>
  );
}
