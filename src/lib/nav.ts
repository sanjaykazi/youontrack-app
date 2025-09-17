import type { IconName } from '../components/Icon';

export type NavItem = {
  key: string;
  to: string;
  label: string;
  icon: IconName;
};

export const ALL_NAV_ITEMS: NavItem[] = [
  { key: 'finance', to: '/finance', label: 'Finance', icon: 'finance' },
  { key: 'portfolios', to: '/portfolios', label: 'Portfolios', icon: 'portfolio' },
  { key: 'networth', to: '/networth', label: 'Net Worth', icon: 'networth' },
  { key: 'plan', to: '/plan', label: 'Plan', icon: 'plan' },
  { key: 'expenses', to: '/expenses', label: 'Expenses', icon: 'expense' },
  { key: 'sip', to: '/sip', label: 'SIP', icon: 'sip' },
  { key: 'journal', to: '/journal', label: 'Journal', icon: 'journal' },
  { key: 'books', to: '/books', label: 'Books', icon: 'book' },
  { key: 'schedule', to: '/schedule', label: 'Schedule', icon: 'schedule' },
  { key: 'life', to: '/life', label: 'Life', icon: 'life' },
  { key: 'loans', to: '/loans', label: 'Loans', icon: 'loan' },
  { key: 'salary', to: '/salary', label: 'Salary', icon: 'salary' },
  { key: 'lifespan', to: '/lifespan', label: 'Lifespan', icon: 'lifespan' },
  { key: 'utilities', to: '/utilities', label: 'Utilities', icon: 'utilities' },
  { key: 'ratios', to: '/ratios', label: 'Ratios', icon: 'ratios' },
  { key: 'purchases', to: '/purchases', label: 'Purchases', icon: 'purchase' },
  { key: 'learning', to: '/learning', label: 'Learning', icon: 'learning' },
  { key: 'modules', to: '/modules', label: 'Modules', icon: 'utilities' },
  { key: 'reader', to: '/reader', label: 'Reader', icon: 'book' },
  { key: 'fitness', to: '/fitness', label: 'Fitness', icon: 'fitness' },
];

// Dock defaults (user can override in Settings)
export const DEFAULT_DOCK_KEYS: string[] = [
  'finance',
  'portfolios',
  'networth',
  'expenses',
  'sip',
  'loans',
  'books',
  'journal',
  'schedule',
  'lifespan',
];