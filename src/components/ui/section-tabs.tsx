'use client';

import type { KeyboardEvent } from 'react';
import './section-tabs.css';

type SectionTabsProps<T extends string> = {
  prefix: string;
  label: string;
  tabs: readonly T[];
  active: T;
  onSelect: (value: T) => void;
};

export default function SectionTabs<T extends string>({ prefix, label, tabs, active, onSelect }: SectionTabsProps<T>) {
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next: number;
    switch (event.key) {
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      default: return;
    }
    event.preventDefault();
    document.getElementById(`${prefix}-tab-${tabs[next]}`)?.focus({ preventScroll: true });
    onSelect(tabs[next]);
  }

  return (
    <div className="section-tabs" role="tablist" aria-label={label} dir="ltr">
      {tabs.map((tab, index) => (
        <button key={tab} id={`${prefix}-tab-${tab}`} type="button" role="tab"
          aria-selected={active === tab} aria-controls={active === tab ? `${prefix}-panel-${tab}` : undefined}
          tabIndex={active === tab ? 0 : -1}
          onClick={() => onSelect(tab)} onKeyDown={event => handleKey(event, index)}>
          <span>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
        </button>
      ))}
      <span aria-hidden="true" className="section-indicator" style={{
        width: `${100 / tabs.length}%`, transform: `translateX(${tabs.indexOf(active) * 100}%)`,
      }} />
    </div>
  );
}
