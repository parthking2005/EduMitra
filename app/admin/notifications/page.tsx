'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { notificationsAPI } from '@/lib/adminApi';

interface Notification {
  id: number;
  student_id: number | null;
  batch_id: number | null;
  phone_number: string;
  title: string;
  subject: string | null;
  message: string;
  notification_type: 'attendance' | 'homework' | 'notice' | 'fee' | 'other';
  status: 'sent' | 'failed' | 'pending';
  sent_at: string;
  created_at: string;
  student_name: string | null;
  parent_name: string | null;
  batch_name: string | null;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const itemsPerPage = 10;
  const toast = useToast();

  useEffect(() => {
    fetchNotifications();
  }, [currentPage, filterType, filterStatus]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const type = filterType === 'all' ? undefined : filterType;
      const status = filterStatus === 'all' ? undefined : filterStatus;
      const response = await notificationsAPI.getAll(currentPage, itemsPerPage, type, status);
      if (response?.success) {
        const notificationsData = response.data?.notifications || [];
        const pagination = response.data?.pagination;
        
        if (Array.isArray(notificationsData)) {
          setNotifications(notificationsData);
          
          if (pagination) {
            setTotalItems(pagination.total || notificationsData.length);
            setTotalPages(pagination.totalPages || 1);
          } else {
            setTotalItems(notificationsData.length);
            setTotalPages(Math.ceil(notificationsData.length / itemsPerPage));
          }
        } else {
          setNotifications([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      } else {
        setNotifications([]);
        setTotalItems(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error('Failed to fetch notifications');
      setNotifications([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (notification: Notification) => {
    setSelectedNotification(notification);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedNotification(null);
  };

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      attendance: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      homework: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      notice: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      fee: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      other: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    };
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${
          colors[type] || colors.other
        }`}
      >
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      sent: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      failed: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    };
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${
          colors[status] || colors.pending
        }`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const columns = [
    {
      key: 'sent_at',
      label: 'Sent At',
      render: (notification: Notification) =>
        notification.sent_at
          ? new Date(notification.sent_at).toLocaleString()
          : 'N/A',
    },
    {
      key: 'title',
      label: 'Title',
    },
    {
      key: 'notification_type',
      label: 'Type',
      render: (notification: Notification) => getTypeBadge(notification.notification_type),
    },
    {
      key: 'phone_number',
      label: 'Phone',
      render: (notification: Notification) => (
        <span className="font-mono text-sm">{notification.phone_number}</span>
      ),
    },
    {
      key: 'student_name',
      label: 'Student',
      render: (notification: Notification) => notification.student_name || 'N/A',
    },
    {
      key: 'batch_name',
      label: 'Batch',
      render: (notification: Notification) => notification.batch_name || 'N/A',
    },
    {
      key: 'status',
      label: 'Status',
      render: (notification: Notification) => getStatusBadge(notification.status),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (notification: Notification) => (
        <button
          onClick={() => handleViewDetails(notification)}
          className="text-primary hover:underline text-sm font-medium"
        >
          View
        </button>
      ),
    },
  ];

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Notifications
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                View all notifications sent to students
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Filter by Type
              </label>
              <select
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="all">All Types</option>
                <option value="attendance">Attendance</option>
                <option value="homework">Homework</option>
                <option value="notice">Notice</option>
                <option value="fee">Fee</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Filter by Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="all">All Status</option>
                <option value="sent">Sent</option>
                <option value="failed">Failed</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={notifications}
              keyExtractor={(notification) => notification.id}
              loading={loading}
              emptyMessage="No notifications found."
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

        {/* View Details Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title="Notification Details"
        >
          {selectedNotification && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Type
                  </label>
                  <div className="mt-1">{getTypeBadge(selectedNotification.notification_type)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Status
                  </label>
                  <div className="mt-1">{getStatusBadge(selectedNotification.status)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Phone Number
                  </label>
                  <p className="mt-1 text-slate-900 dark:text-white font-mono">
                    {selectedNotification.phone_number}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Sent At
                  </label>
                  <p className="mt-1 text-slate-900 dark:text-white">
                    {selectedNotification.sent_at
                      ? new Date(selectedNotification.sent_at).toLocaleString()
                      : 'N/A'}
                  </p>
                </div>
                {selectedNotification.student_name && (
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Student
                    </label>
                    <p className="mt-1 text-slate-900 dark:text-white">
                      {selectedNotification.student_name}
                    </p>
                  </div>
                )}
                {selectedNotification.parent_name && (
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Parent
                    </label>
                    <p className="mt-1 text-slate-900 dark:text-white">
                      {selectedNotification.parent_name}
                    </p>
                  </div>
                )}
                {selectedNotification.batch_name && (
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Batch
                    </label>
                    <p className="mt-1 text-slate-900 dark:text-white">
                      {selectedNotification.batch_name}
                    </p>
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Title
                </label>
                <p className="mt-1 text-slate-900 dark:text-white font-semibold">
                  {selectedNotification.title}
                </p>
              </div>
              {selectedNotification.subject && (
                <div>
                  <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Subject
                  </label>
                  <p className="mt-1 text-slate-900 dark:text-white">
                    {selectedNotification.subject}
                  </p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Message
                </label>
                <div className="mt-1 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <p className="text-slate-900 dark:text-white whitespace-pre-wrap">
                    {selectedNotification.message}
                  </p>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

