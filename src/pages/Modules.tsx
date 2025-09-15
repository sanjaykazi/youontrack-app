import React from 'react';
import { Link } from 'react-router-dom';

const cards = [
  { title: 'Fitness & Wellness', to: '/fitness', desc: 'Workouts, cardio, body metrics, nutrition, health.' },
  { title: 'Finance Tracker', to: '/finance', desc: 'Income, expenses, budget, debts, investments, insurance, net worth.' },
  { title: 'Daily Expenses', to: '/expenses', desc: 'Add expenses or goal contributions. Auto-updates budgets and goals.' },
  { title: 'Major Purchase Planning', to: '/purchases', desc: 'Car, bike, home goals, thresholds, EMIs, readiness.' },
  { title: 'Learning & Habits', to: '/learning', desc: 'Books, courses, journal, habits.' },
  { title: 'Books & Reading', to: '/books', desc: 'Track books and reading time with a live timer.' },
  { title: 'Utilities', to: '/utilities', desc: 'Bills, subscriptions, dates, contacts, travel, documents.' },
  { title: 'Journal', to: '/journal', desc: 'Daily notes and reflections with tags and search.' },
  { title: 'Schedule', to: '/schedule', desc: 'Add events with date/time, durations, tags; mark done.' },
  { title: 'Ratios & Goals', to: '/ratios', desc: 'Savings, DTI, Emergency Fund, Housing.' },
  { title: 'Net Worth & Policies', to: '/networth', desc: 'Track assets, liabilities, insurance, EF progress.' },
  { title: 'Life in Days', to: '/life', desc: 'See life on a calendar, mark special days, and keep them forever.' },
  { title: 'Loan EMI', to: '/loans', desc: 'Track loans, EMIs, outstanding, and due dates.' },
  { title: 'Settings', to: '/settings', desc: 'Security, sync, backups (placeholders).' },
];

export default function Modules() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Modules</h1>
      <p className="mt-2 text-gray-600">Jump into any area. Data is stored locally on this device.</p>
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="block rounded-lg border p-4 hover:shadow-sm hover:border-indigo-200 hover:bg-indigo-50">
            <div className="font-medium">{c.title}</div>
            <div className="mt-1 text-sm text-gray-600">{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

