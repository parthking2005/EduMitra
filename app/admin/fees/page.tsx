'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { feesAPI } from '@/lib/adminApi';
import { useRouter } from 'next/navigation';

interface Fee {
  id: number;
  student_id: number;
  student_name: string;
  amount: number;
  due_date: string;
  paid: boolean;
  paid_date: string | null;
  status: 'pending' | 'paid' | 'overdue';
}

export default function FeesPage() {
  const router = useRouter();
  const [fees, setFees] = useState<Fee[]>([]);
  const [allFees, setAllFees] = useState<Fee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'overdue'>(
    'all'
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;
  const toast = useToast();

  useEffect(() => {
    fetchFees();
  }, [currentPage]);

  const fetchFees = async () => {
    try {
      setLoading(true);
      const response = await feesAPI.getAll(currentPage, itemsPerPage);
      if (response?.success) {
        const feesData = response.data?.data?.fees || response.data?.fees || response.data;
        if (Array.isArray(feesData)) {
          setAllFees(feesData);
          const total = response.data?.data?.count || response.data?.count || response.count || feesData.length;
          setTotalItems(total);
          setTotalPages(Math.ceil(total / itemsPerPage));
        } else {
          setAllFees([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      } else {
        setAllFees([]);
        setTotalItems(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to fetch fees');
      setAllFees([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPaid = async (id: number) => {
    try {
      await feesAPI.markPaid(id, { paid_date: new Date().toISOString() });
      toast.success('Fee marked as paid');
      setCurrentPage(1);
      fetchFees();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to mark fee as paid');
    }
  };

  const handleSendReminder = async (id: number) => {
    try {
      await feesAPI.sendReminder(id);
      toast.success('Reminder sent successfully');
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || 'Failed to send reminder'
      );
    }
  };

  const getStatusBadge = (fee: Fee) => {
    if (!fee) return null;
    
    if (fee.paid) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400">
          Paid
        </span>
      );
    }
    const isOverdue = fee.due_date && new Date(fee.due_date) < new Date();
    if (isOverdue) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400">
          Overdue
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-400">
        Pending
      </span>
    );
  };

  // Note: Filtering is done client-side on current page data
  // For better performance with large datasets, filtering should be done server-side
  useEffect(() => {
    const filteredFees = Array.isArray(allFees) ? allFees.filter((fee) => {
      if (!fee) return false;
      if (filter === 'all') return true;
      if (filter === 'paid') return fee.paid;
      if (filter === 'pending') return !fee.paid && fee.due_date && new Date(fee.due_date) >= new Date();
      if (filter === 'overdue') return !fee.paid && fee.due_date && new Date(fee.due_date) < new Date();
      return true;
    }) : [];
    setFees(filteredFees);
  }, [allFees, filter]);

  const columns = [
    { key: 'student_name', label: 'Student' },
    {
      key: 'amount',
      label: 'Amount',
      render: (fee: Fee) => `₹${fee?.amount?.toLocaleString() || '0'}`,
    },
    {
      key: 'due_date',
      label: 'Due Date',
      render: (fee: Fee) => fee?.due_date ? new Date(fee.due_date).toLocaleDateString() : 'N/A',
    },
    {
      key: 'status',
      label: 'Status',
      render: (fee: Fee) => getStatusBadge(fee),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (fee: Fee) => (
        <div className="flex gap-2">
          {!fee.paid && (
            <>
              <button
                onClick={() => handleMarkPaid(fee.id)}
                className="px-3 py-1 text-xs font-medium text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition-colors"
              >
                Mark Paid
              </button>
              <button
                onClick={() => handleSendReminder(fee.id)}
                className="px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10 rounded transition-colors"
              >
                Send Reminder
              </button>
            </>
          )}
          {fee?.paid && fee?.paid_date && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Paid on {new Date(fee.paid_date).toLocaleDateString()}
            </span>
          )}
        </div>
      ),
    },
  ];

  // Calculate stats from all fees (you might want to fetch this separately from backend)
  const stats = {
    total: Array.isArray(allFees) ? allFees.reduce((sum, fee) => sum + (fee?.amount || 0), 0) : 0,
    paid: Array.isArray(allFees) ? allFees.filter((f) => f?.paid).reduce((sum, fee) => sum + (fee?.amount || 0), 0) : 0,
    pending: Array.isArray(allFees) 
      ? allFees.filter((f) => !f?.paid).reduce((sum, fee) => sum + (fee?.amount || 0), 0)
      : 0,
    overdue: Array.isArray(allFees)
      ? allFees.filter((f) => !f?.paid && f?.due_date && new Date(f.due_date) < new Date())
          .reduce((sum, fee) => sum + (fee?.amount || 0), 0)
      : 0,
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Fees Management
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Track and manage student fees
              </p>
            </div>
            <button
              onClick={() => router.push('/admin/fees/structure')}
              className="flex items-center justify-center gap-2 h-12 px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">settings</span>
              Manage Fee Structure
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                Total
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                ₹{stats.total.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                Paid
              </p>
              <p className="text-xl font-bold text-green-600 dark:text-green-400 mt-1">
                ₹{stats.paid.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                Pending
              </p>
              <p className="text-xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">
                ₹{stats.pending.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                Overdue
              </p>
              <p className="text-xl font-bold text-red-600 dark:text-red-400 mt-1">
                ₹{stats.overdue.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-2 flex-wrap">
            {(['all', 'pending', 'paid', 'overdue'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === f
                    ? 'bg-primary text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-primary'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={fees}
              keyExtractor={(fee) => fee.id}
              loading={loading}
              emptyMessage="No fees found."
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

