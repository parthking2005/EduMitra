'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const adminMenuItems = [
    { icon: 'dashboard', label: 'Dashboard', href: '/admin/dashboard' },
    { icon: 'groups', label: 'Students', href: '/admin/students' },
    { icon: 'calendar_today', label: 'Batches', href: '/admin/batches' },
    { icon: 'person', label: 'Teachers', href: '/admin/teachers' },
    { icon: 'receipt_long', label: 'Fees', href: '/admin/fees' },
    { icon: 'notifications', label: 'Notifications', href: '/admin/notifications' },
  ];

  const teacherMenuItems = [
    { icon: 'dashboard', label: 'Dashboard', href: '/teacher/dashboard' },
    { icon: 'groups', label: 'Students', href: '/teacher/students' },
    { icon: 'co_present', label: 'Attendance', href: '/teacher/attendance' },
    { icon: 'assignment', label: 'Homework', href: '/teacher/homework' },
    { icon: 'campaign', label: 'Notices', href: '/teacher/notices' },
  ];

  const menuItems =
    user?.role === 'teacher' ? teacherMenuItems : adminMenuItems;

  return (
    <div className="relative flex min-h-screen w-full">
      {/* Sidebar Navigation */}
      <aside
        className={`sticky top-0 h-screen w-64 bg-white dark:bg-background-dark dark:border-r dark:border-slate-800 p-4 flex-col gap-4 ${
          sidebarOpen ? 'flex' : 'hidden'
        } lg:flex z-20`}
      >
        <div className="flex items-center gap-2 h-16 px-2">
          <span className="material-symbols-outlined text-primary text-3xl">
            school
          </span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            EduMitra
          </h1>
        </div>
        <ul className="flex flex-col gap-2">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <li key={item.label}>
                <Link
                  className={`flex h-12 items-center gap-4 rounded-lg px-4 transition-colors ${
                    isActive
                      ? 'bg-primary/20 text-primary'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-primary/10 dark:hover:bg-primary/20 hover:text-primary dark:hover:text-primary'
                  }`}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="material-symbols-outlined">{item.icon}</span>
                  <p className="text-base font-semibold leading-tight truncate">
                    {item.label}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-auto pt-4">
          <button
            onClick={handleLogout}
            className="flex h-12 w-full items-center gap-4 rounded-lg px-4 text-slate-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            <span className="material-symbols-outlined">logout</span>
            <p className="text-base font-semibold leading-tight truncate">
              Logout
            </p>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-10 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header Bar */}
        <header className="sticky top-0 z-10 flex items-center bg-background-light/80 dark:bg-background-dark/80 backdrop-blur-sm p-4 h-20 border-b border-slate-200 dark:border-slate-800">
          <button
            className="lg:hidden mr-4 p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <span className="material-symbols-outlined text-slate-800 dark:text-slate-200">
              menu
            </span>
          </button>
          <div className="flex-1">
            <h2 className="text-slate-800 dark:text-slate-200 text-2xl font-bold leading-tight tracking-tight">
              Welcome, {user?.name || 'Admin'}!
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Here's your dashboard overview for today.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (user?.role === 'admin' || user?.role === 'owner') {
                  router.push('/admin/notifications');
                }
              }}
              className="relative flex items-center justify-center rounded-full h-12 w-12 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            </button>
            <div className="flex items-center gap-3">
              <div className="bg-primary aspect-square rounded-full size-12 flex items-center justify-center text-white font-semibold">
                {user?.name?.charAt(0).toUpperCase() || 'A'}
              </div>
              <div className="hidden md:flex flex-col text-right">
                <p className="text-slate-800 dark:text-slate-200 font-semibold">
                  {user?.name || 'Admin'}
                </p>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  {user?.email || 'admin@edumitra.com'}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

