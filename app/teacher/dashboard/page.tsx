'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Link from 'next/link';
import { teacherBatchesAPI, teacherHomeworkAPI } from '@/lib/teacherApi';
import { useAuthStore } from '@/store/authStore';

interface Batch {
  id: number;
  name: string;
  teacher_name?: string;
  start_time: string | null;
  end_time: string | null;
  days_of_week: string[] | null;
  student_count?: number;
}

interface RecentHomework {
  id: number;
  title: string;
  batch_name: string;
  due_date: string;
}

export default function TeacherDashboard() {
  const { user } = useAuthStore();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [recentHomework, setRecentHomework] = useState<RecentHomework[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [batchesRes, homeworkRes] = await Promise.all([
        teacherBatchesAPI.getMyBatches().catch(() => ({ success: false, data: {} })),
        teacherHomeworkAPI.getMyHomework().catch(() => ({ success: false, data: {} })),
      ]);

      // Extract batches from nested response structure: { success: true, data: { batches: [...], count: ... } }
      if (batchesRes?.success) {
        const batchesData = batchesRes.data?.batches || batchesRes.data?.data?.batches || (Array.isArray(batchesRes.data) ? batchesRes.data : []);
        if (Array.isArray(batchesData)) {
          setBatches(batchesData);
        } else {
          setBatches([]);
        }
      } else {
        setBatches([]);
      }

      // Extract homework from nested response structure: { success: true, data: { homework: [...], count: ... } }
      if (homeworkRes?.success) {
        const homeworkData = homeworkRes.data?.homework || homeworkRes.data?.data?.homework || (Array.isArray(homeworkRes.data) ? homeworkRes.data : []);
        if (Array.isArray(homeworkData)) {
          setRecentHomework(homeworkData.slice(0, 5));
        } else {
          setRecentHomework([]);
        }
      } else {
        setRecentHomework([]);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      setBatches([]);
      setRecentHomework([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <DashboardLayout>
        {loading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <p className="text-slate-600 dark:text-slate-400">Loading...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Welcome Section */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Welcome, {user?.name}!
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mt-2">
                Manage your classes, mark attendance, and assign homework.
              </p>
            </div>

            {/* My Batches */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                My Batches
              </h2>
              {Array.isArray(batches) && batches.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {batches.map((batch) => (
                    <div
                      key={batch?.id}
                      className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-primary dark:hover:border-primary transition-colors"
                    >
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {batch?.name || 'N/A'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-500 mt-2">
                        {(() => {
                          const parts = [];
                          if (batch?.start_time && batch?.end_time) {
                            parts.push(`${batch.start_time} - ${batch.end_time}`);
                          }
                          if (batch?.days_of_week && batch.days_of_week.length > 0) {
                            const days = batch.days_of_week.map(d => d.substring(0, 3)).join(', ');
                            parts.push(days);
                          }
                          return parts.length > 0 ? parts.join(' | ') : 'Schedule not set';
                        })()}
                      </p>
                      <div className="flex items-center gap-2 mt-3 text-xs text-slate-600 dark:text-slate-400">
                        <span className="material-symbols-outlined text-sm">
                          groups
                        </span>
                        <span>{batch?.student_count ?? 0} students</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-600 dark:text-slate-400 text-center py-8">
                  No batches assigned yet
                </p>
              )}
            </div>

            {/* Recent Homework */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Recent Homework
                </h2>
                <Link
                  href="/teacher/homework"
                  className="text-sm text-primary hover:underline"
                >
                  View All
                </Link>
              </div>
              {Array.isArray(recentHomework) && recentHomework.length > 0 ? (
                <div className="space-y-3">
                  {recentHomework.map((hw) => (
                    <div
                      key={hw?.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {hw?.title || 'N/A'}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {hw?.batch_name || 'N/A'}
                        </p>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-500">
                        Due: {hw?.due_date ? new Date(hw.due_date).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-600 dark:text-slate-400 text-center py-8">
                  No homework assignments yet
                </p>
              )}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                href="/teacher/attendance"
                className="flex items-center gap-4 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary hover:shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-4xl text-primary">
                  co_present
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    Mark Attendance
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Track student presence
                  </p>
                </div>
              </Link>

              <Link
                href="/teacher/homework"
                className="flex items-center gap-4 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary hover:shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-4xl text-primary">
                  assignment
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    Add Homework
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Assign new tasks
                  </p>
                </div>
              </Link>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}

