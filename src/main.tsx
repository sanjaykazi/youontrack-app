import React from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App';
import Home from './pages/Home';
import Reader from './pages/Reader';
import Plan from './pages/Plan';
import SIP from './pages/SIP';
import Modules from './pages/Modules';
import Fitness from './pages/Fitness';
import FinanceTracker from './pages/FinanceTracker';
import FinanceDashboard from './pages/FinanceDashboard';
import DailyExpenses from './pages/DailyExpenses';
import Purchases from './pages/Purchases';
import LearningHabits from './pages/LearningHabits';
import Books from './pages/Books';
import Utilities from './pages/Utilities';
import Ratios from './pages/Ratios';
import Settings from './pages/Settings';
import ImportPage from './pages/Import';
import Journal from './pages/Journal';
import Schedule from './pages/Schedule';
import NetWorth from './pages/NetWorth';
import Life from './pages/Life';
import LoanEMI from './pages/LoanEMI';
import ItemLifespan from './pages/ItemLifespan';
import Portfolios from './pages/Portfolios';
import Salary from './pages/Salary';
import { seedDemoData } from './lib/demo';
import './index.css';
import { initTheme } from './lib/theme';

// Seed demo data on startup without overwriting existing user entries
try { seedDemoData(false); } catch {}

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: 'reader', element: <Reader /> },
      { path: 'plan', element: <Plan /> },
      { path: 'sip', element: <SIP /> },
      { path: 'modules', element: <Modules /> },
      { path: 'fitness', element: <Fitness /> },
      { path: 'finance', element: <FinanceDashboard /> },
      { path: 'finance/records', element: <FinanceTracker /> },
      { path: 'expenses', element: <DailyExpenses /> },
      { path: 'purchases', element: <Purchases /> },
      { path: 'learning', element: <LearningHabits /> },
      { path: 'books', element: <Books /> },
      { path: 'utilities', element: <Utilities /> },
      { path: 'ratios', element: <Ratios /> },
      { path: 'settings', element: <Settings /> },
      { path: 'import', element: <ImportPage /> },
      { path: 'journal', element: <Journal /> },
      { path: 'schedule', element: <Schedule /> },
      { path: 'networth', element: <NetWorth /> },
      { path: 'life', element: <Life /> },
      { path: 'loans', element: <LoanEMI /> },
      { path: 'lifespan', element: <ItemLifespan /> },
      { path: 'salary', element: <Salary /> },
      { path: 'portfolios', element: <Portfolios /> },
    ],
  },
]);

import { AuthProvider } from './lib/auth';

initTheme();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);

