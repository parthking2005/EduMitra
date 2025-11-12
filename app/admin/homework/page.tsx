'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { homeworkAPI, batchesAPI } from '@/lib/adminApi';

interface Homework {
  id: number;
  batch_id: number;
  batch_name: string;
  title: string;
  description: string;
  due_date: string;
  created_at: string;
}

interface Batch {
  id: number;
  name: string;
}

export default function HomeworkPage() {
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;
  const toast = useToast();

  const [formData, setFormData] = useState({
    batch_id: '',
    title: '',
    description: '',
    due_date: '',
    send_now: false,
  });

  useEffect(() => {
    fetchHomeworks();
    fetchBatches();
  }, [currentPage]);

  const fetchHomeworks = async () => {
    try {
      setLoading(true);
      const response = await homeworkAPI.getAll(currentPage, itemsPerPage);
      if (response?.success) {
        const homeworkData = response.data?.homework || [];
        const pagination = response.data?.pagination;
        
        if (Array.isArray(homeworkData)) {
          setHomeworks(homeworkData);
          
          if (pagination) {
            setTotalItems(pagination.total || homeworkData.length);
            setTotalPages(pagination.totalPages || 1);
          } else {
            setTotalItems(homeworkData.length);
            setTotalPages(Math.ceil(homeworkData.length / itemsPerPage));
          }
        } else {
          setHomeworks([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      } else {
        setHomeworks([]);
        setTotalItems(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error('Failed to fetch homework');
      setHomeworks([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatches = async () => {
    try {
      const response = await batchesAPI.getAll();
      if (response.success) {
        setBatches(response.data || []);
      }
    } catch (error: any) {
      console.error('Failed to fetch batches');
    }
  };

  const handleOpenModal = () => {
    setFormData({
      batch_id: '',
      title: '',
      description: '',
      due_date: '',
      send_now: false,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await homeworkAPI.create({
        ...formData,
        batch_id: parseInt(formData.batch_id),
      });
      toast.success(
        formData.send_now
          ? 'Homework created and notifications sent'
          : 'Homework created successfully'
      );
      handleCloseModal();
      setCurrentPage(1);
      fetchHomeworks();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create homework');
    }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'batch_name', label: 'Batch' },
    {
      key: 'description',
      label: 'Description',
      render: (hw: Homework) => (
        <div className="max-w-xs truncate">{hw.description}</div>
      ),
    },
    {
      key: 'due_date',
      label: 'Due Date',
      render: (hw: Homework) => new Date(hw.due_date).toLocaleDateString(),
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (hw: Homework) => new Date(hw.created_at).toLocaleDateString(),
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
                Homework Management
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Create and manage homework assignments
              </p>
            </div>
            <button
              onClick={handleOpenModal}
              className="flex items-center justify-center gap-2 h-12 px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">add</span>
              Create Homework
            </button>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={homeworks}
              keyExtractor={(hw) => hw.id}
              loading={loading}
              emptyMessage="No homework assignments found. Create your first assignment to get started."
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

        {/* Create Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title="Create Homework Assignment"
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Batch *
              </label>
              <select
                value={formData.batch_id}
                onChange={(e) =>
                  setFormData({ ...formData, batch_id: e.target.value })
                }
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
                required
              >
                <option value="">Select a batch</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="e.g., Chapter 5 Exercise"
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Describe the homework assignment..."
                rows={4}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Due Date *
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) =>
                  setFormData({ ...formData, due_date: e.target.value })
                }
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
                required
              />
            </div>
            <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <input
                type="checkbox"
                id="send_now"
                checked={formData.send_now}
                onChange={(e) =>
                  setFormData({ ...formData, send_now: e.target.checked })
                }
                className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
              />
              <label
                htmlFor="send_now"
                className="text-sm font-medium text-slate-900 dark:text-white"
              >
                Send notification to students immediately
              </label>
            </div>
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                Create Homework
              </button>
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex-1 h-12 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

