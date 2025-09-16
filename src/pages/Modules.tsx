import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';

const cards = [
  { icon: 'fitness', title: 'Fitness & Wellness', to: '/fitness', desc: 'Workouts, cardio, body metrics, nutrition, health.' },
  { icon: 'finance', title: 'Finance Tracker', to: '/finance', desc: 'Income, expenses, budget, debts, investments, insurance, net worth.' },
  { icon: 'expense', title: 'Daily Expenses', to: '/expenses', desc: 'Add expenses or goal contributions. Auto-updates budgets and goals.' },
  { icon: 'purchase', title: 'Major Purchase Planning', to: '/purchases', desc: 'Car, bike, home goals, thresholds, EMIs, readiness.' },
  { icon: 'learning', title: 'Learning & Habits', to: '/learning', desc: 'Books, courses, journal, habits.' },
  { icon: 'book', title: 'Books & Reading', to: '/books', desc: 'Track books and reading time with a live timer.' },
  { icon: 'utilities', title: 'Utilities', to: '/utilities', desc: 'Bills, subscriptions, dates, contacts, travel, documents.' },
  { icon: 'journal', title: 'Journal', to: '/journal', desc: 'Daily notes and reflections with tags and search.' },
  { icon: 'schedule', title: 'Schedule', to: '/schedule', desc: 'Add events with date/time, durations, tags; mark done.' },
  { icon: 'ratios', title: 'Ratios & Goals', to: '/ratios', desc: 'Savings, DTI, Emergency Fund, Housing.' },
  { icon: 'networth', title: 'Net Worth & Policies', to: '/networth', desc: 'Track assets, liabilities, insurance, EF progress.' },
  { icon: 'lifespan', title: 'Item Lifespan', to: '/lifespan', desc: 'Log purchases, see how long they lasted; mark ended/lost.' },
  { icon: 'salary', title: 'Salary & Taxes', to: '/salary', desc: 'Track payslips, bonuses, reimbursements, and taxes. Rich summaries and charts.' },
  { icon: 'settings', title: 'Settings', to: '/settings', desc: 'Security, sync, backups (placeholders).' },
  { icon: 'portfolio', title: 'Portfolios', to: '/portfolios', desc: 'Create multiple portfolios and track holdings, value, and P/L.' },
] as const;

export default function Modules() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Modules</h1>
      <p className="mt-2 text-gray-600">Jump into any area. Data is stored locally on this device.</p>
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="block rounded-lg border p-4 hover:shadow-sm hover:border-indigo-200 hover:bg-indigo-50">
            <div className="flex items-center gap-3">
              <Icon name={c.icon as any} className="h-6 w-6 text-indigo-600" />
              <div className="font-medium">{c.title}</div>
            </div>
            <div className="mt-1 text-sm text-gray-600">{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

