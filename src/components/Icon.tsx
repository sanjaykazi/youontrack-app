import React from 'react';

export type IconName =
  | 'fitness'
  | 'finance'
  | 'expense'
  | 'purchase'
  | 'learning'
  | 'book'
  | 'utilities'
  | 'journal'
  | 'schedule'
  | 'ratios'
  | 'networth'
  | 'life'
  | 'loan'
  | 'lifespan'
  | 'settings'
  | 'plan'
  | 'sip'
  | 'import'
  | 'salary'
  | 'portfolio';

export default function Icon({ name, className }: { name: IconName; className?: string }) {
  const props = { className: className ?? 'h-6 w-6', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as any;
  switch (name) {
    case 'fitness':
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M6 6l12 12M6 18L18 6"/><path d="M4 10h4M16 14h4M10 4v4M14 16v4"/></svg>
      );
    case 'finance': // wallet
      return (
        <svg viewBox="0 0 24 24" {...props}><rect x="3" y="7" width="18" height="12" rx="2"/><path d="M17 7V5a2 2 0 0 0-2-2H5"/><circle cx="17" cy="13" r="1"/></svg>
      );
    case 'expense': // receipt
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>
      );
    case 'purchase': // cart
      return (
        <svg viewBox="0 0 24 24" {...props}><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/><path d="M3 5h2l1 7h11l2-5H6"/></svg>
      );
    case 'learning': // graduation cap
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M3 8l9-4 9 4-9 4-9-4z"/><path d="M21 10v4"/><path d="M12 12l-7-3v6c3 2 11 2 14 0v-6l-7 3z"/></svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M4 5a2 2 0 0 1 2-2h11v16H6a2 2 0 0 0-2 2V5z"/><path d="M6 3v16"/></svg>
      );
    case 'utilities': // wrench
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M21 7a7 7 0 0 1-9.9 9.9L4 24l-4-4 7.1-7.1A7 7 0 0 1 21 7z"/></svg>
      );
    case 'journal': // notebook
      return (
        <svg viewBox="0 0 24 24" {...props}><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h6"/><path d="M5 7h-2"/></svg>
      );
    case 'schedule': // calendar
      return (
        <svg viewBox="0 0 24 24" {...props}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
      );
    case 'ratios': // pie chart
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M12 3v9l7.5 7.5A9.5 9.5 0 1 1 12 3z"/><path d="M13 3a9 9 0 0 1 8 8h-8V3z"/></svg>
      );
    case 'networth': // trending up
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M3 17l6-6 4 4 7-7"/><path d="M14 5h7v7"/></svg>
      );
    case 'life': // heart
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 1 0-7.8 7.8l8.8 8.8 8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/></svg>
      );
    case 'loan': // bank
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M3 10h18"/><path d="M12 3l9 5H3l9-5z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/></svg>
      );
    case 'lifespan': // hourglass
      return (
        <svg viewBox="0 0 24 24" {...props}><path d="M6 2h12M6 22h12"/><path d="M8 2v5a4 4 0 0 0 8 0V2"/><path d="M16 22v-5a4 4 0 0 0-8 0v5"/></svg>
      );
    case 'settings': // gear
      return (
        <svg viewBox="0 0 24 24" {...props}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06A2 2 0 1 1 7.04 3.3l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06A2 2 0 1 1 20.7 7.04l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51"/></svg>
      );
    case 'plan': // clipboard list
      return (<svg viewBox="0 0 24 24" {...props}><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 2h6v4H9z"/><path d="M9 10h6M9 14h6"/></svg>);
    case 'sip': // target
      return (<svg viewBox="0 0 24 24" {...props}><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4M2 12h4M12 22v-4M22 12h-4"/></svg>);
    case 'import': // download
      return (<svg viewBox="0 0 24 24" {...props}><path d="M12 3v12"/><path d="M8 11l4 4 4-4"/><path d="M4 21h16"/></svg>);
    case 'salary': // rupee sign
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M6 4h10M6 8h10"/>
          <path d="M12 8v8"/>
          <path d="M12 12h6"/>
          <path d="M12 16H8"/>
        </svg>
      );
    case 'portfolio': // briefcase chart
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <rect x="3" y="7" width="18" height="12" rx="2"/>
          <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>
          <path d="M8 13v3M12 11v5M16 12v4"/>
        </svg>
      );
    default:
      return <span className={className}>•</span>;
  }
}

