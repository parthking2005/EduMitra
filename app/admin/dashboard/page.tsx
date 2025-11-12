'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import { dashboardAPI } from '@/lib/api';
import Link from 'next/link';

interface DashboardStats {
  totalStudents: number;
  pendingFees: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await dashboardAPI.getStats();
        if (response?.success && response?.data) {
          setStats(response.data);
        } else {
          setStats(null);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
        setStats(null);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const quickActions = [
    {
      icon: 'person_add',
      label: 'Add Student',
      href: '/admin/students',
    },
    {
      icon: 'calendar_add_on',
      label: 'Create Batch',
      href: '/admin/batches',
    },
    {
      icon: 'person_add',
      label: 'Add Teacher',
      href: '/admin/teachers',
    },
    {
      icon: 'receipt_long',
      label: 'Manage Fees',
      href: '/admin/fees',
    },
  ];

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <DashboardLayout>
        {loading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <p className="text-slate-600 dark:text-slate-400">Loading...</p>
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="flex flex-col gap-2 rounded-xl p-4 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base font-medium leading-normal">
                    Total Students
                  </p>
                  <span className="material-symbols-outlined text-primary">
                    groups
                  </span>
                </div>
                <p className="text-slate-900 dark:text-slate-100 tracking-tight text-2xl sm:text-3xl font-bold leading-tight">
                  {stats?.totalStudents?.toLocaleString() || '0'}
                </p>
                <p className="text-slate-500 text-xs sm:text-sm font-medium leading-normal">
                  Total enrolled
                </p>
              </div>

              <div className="flex flex-col gap-2 rounded-xl p-4 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base font-medium leading-normal">
                    Pending Fees
                  </p>
                  <span className="material-symbols-outlined text-primary">
                    currency_rupee
                  </span>
                </div>
                <p className="text-slate-900 dark:text-slate-100 tracking-tight text-2xl sm:text-3xl font-bold leading-tight">
                  ₹{stats?.pendingFees?.toLocaleString() || '0'}
                </p>
                <Link
                  href="/admin/fees"
                  className="text-primary text-xs sm:text-sm font-medium leading-normal hover:underline"
                >
                  View details →
                </Link>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-6 sm:mt-8">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                Quick Actions
              </h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {quickActions.map((action) => (
                  <Link
                    key={action.label}
                    href={action.href}
                    className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary hover:shadow-md transition-all"
                  >
                    <span className="material-symbols-outlined text-4xl text-primary">
                      {action.icon}
                    </span>
                    <span className="text-sm font-semibold text-center text-slate-900 dark:text-white">
                      {action.label}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

          </>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}

