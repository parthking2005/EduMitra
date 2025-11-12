'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { teacherHomeworkAPI, teacherBatchesAPI } from '@/lib/teacherApi';

interface Homework {
  id: number;
  batch_id: number;
  batch_name: string;
  title: string;
  description: string;
  due_date?: string;
  sent_on?: string;
  created_at?: string;
  updated_at?: string;
}

interface Batch {
  id: number;
  name: string;
}

/**
 * Gets the current date in YYYY-MM-DD format for HTML date input
 * @returns Current date string in YYYY-MM-DD format
 */
const getCurrentDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function TeacherHomeworkPage() {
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
    due_date: getCurrentDate(),
    send_now: false,
  });

  useEffect(() => {
    fetchHomeworks();
    fetchBatches();
  }, [currentPage]);

  const fetchHomeworks = async () => {
    try {
      setLoading(true);
      const response = await teacherHomeworkAPI.getMyHomework('homework', currentPage, itemsPerPage);
      if (response?.success) {
        const homeworkData = response.data?.homework || [];
        const pagination = response.data?.pagination;
        
        if (Array.isArray(homeworkData)) {
          // Convert and filter homework items - handle both string and number IDs
          const validHomeworks = homeworkData
            .filter((hw: any) => hw && (hw.id !== null && hw.id !== undefined))
            .map((hw: any) => ({
              ...hw,
              id: typeof hw.id === 'string' ? parseInt(hw.id, 10) : hw.id,
              batch_id: typeof hw.batch_id === 'string' ? parseInt(hw.batch_id, 10) : hw.batch_id,
            }))
            .filter((hw: Homework) => !isNaN(hw.id) && hw.id > 0);
          
          setHomeworks(validHomeworks);
          
          if (pagination) {
            setTotalItems(pagination.total || validHomeworks.length);
            setTotalPages(pagination.totalPages || 1);
          } else {
            setTotalItems(validHomeworks.length);
            setTotalPages(Math.ceil(validHomeworks.length / itemsPerPage));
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
      const response = await teacherBatchesAPI.getMyBatches();
      if (response?.success && Array.isArray(response.data?.batches)) {
        setBatches(response.data.batches);
      } else {
        setBatches([]);
      }
    } catch (error: any) {
      console.error('Failed to fetch batches:', error);
      setBatches([]);
    }
  };

  const [editingHomework, setEditingHomework] = useState<Homework | null>(null);

  const handleOpenModal = (homework?: Homework) => {
    // If homework is provided, validate it has a valid ID
    if (homework !== undefined && homework !== null) {
      if (!homework.id || typeof homework.id !== 'number' || homework.id <= 0) {
        toast.error('Homework data is invalid. Please refresh and try again.');
        console.error('Homework object missing ID:', homework);
        return;
      }
      
      setEditingHomework(homework);
      setFormData({
        batch_id: homework.batch_id ? homework.batch_id.toString() : '',
        title: homework.title || '',
        description: homework.description || '',
        due_date: homework.due_date || '',
        send_now: false,
      });
    } else {
      // Create new homework - reset form
      setEditingHomework(null);
      setFormData({
        batch_id: '',
        title: '',
        description: '',
        due_date: getCurrentDate(),
        send_now: false,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingHomework(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingHomework) {
        // Validate that editingHomework has a valid ID
        if (!editingHomework.id) {
          toast.error('Homework ID is missing. Please refresh and try again.');
          return;
        }
        
        const response = await teacherHomeworkAPI.update(editingHomework.id, {
          title: formData.title,
          description: formData.description,
        });
        if (response?.success) {
          toast.success('Homework updated successfully');
          handleCloseModal();
          fetchHomeworks();
        } else {
          toast.error(response?.message || 'Failed to update homework');
        }
      } else {
        if (!formData.batch_id) {
          toast.error('Please select a batch');
          return;
        }
        
        const response = await teacherHomeworkAPI.create({
          batchId: parseInt(formData.batch_id),
          title: formData.title,
          description: formData.description,
          dueDate: formData.due_date || undefined,
          sendNow: formData.send_now,
        });
        if (response?.success) {
          toast.success(
            formData.send_now
              ? 'Homework created and notifications sent'
              : 'Homework created successfully'
          );
          handleCloseModal();
          setCurrentPage(1);
          fetchHomeworks();
        } else {
          toast.error(response?.message || 'Failed to create homework');
        }
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || 'Failed to save homework';
      toast.error(errorMessage);
      console.error('Homework save error:', error);
    }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'batch_name', label: 'Batch' },
    {
      key: 'description',
      label: 'Description',
      render: (hw: Homework) => (
        <div className="max-w-xs truncate">{hw?.description || 'N/A'}</div>
      ),
    },
    {
      key: 'sent_on',
      label: 'Sent On',
      render: (hw: Homework) => hw?.sent_on ? new Date(hw.sent_on).toLocaleDateString() : 'N/A',
    },
    {
      key: 'updated_at',
      label: 'Updated',
      render: (hw: Homework) => hw?.updated_at ? new Date(hw.updated_at).toLocaleDateString() : (hw?.created_at ? new Date(hw.created_at).toLocaleDateString() : 'N/A'),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (hw: Homework) => {
        if (!hw || !hw.id) {
          return <span className="text-slate-400 text-sm">N/A</span>;
        }
        return (
          <button
            onClick={() => handleOpenModal(hw)}
            className="text-primary hover:underline text-sm font-medium"
          >
            Edit
          </button>
        );
      },
    },
  ];

  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Homework Management
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Create and manage homework assignments for your batches
              </p>
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center justify-center gap-2 h-12 px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">add</span>
              Create Homework
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={homeworks}
              keyExtractor={(hw, index) => hw?.id?.toString() || `hw-index-${index}`}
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

        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={editingHomework ? 'Edit Homework Assignment' : 'Create Homework Assignment'}
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {!editingHomework && (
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
            )}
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
            {!editingHomework && (
              <>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                    Due Date (Optional)
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) =>
                  setFormData({ ...formData, due_date: e.target.value })
                }
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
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
              </>
            )}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                {editingHomework ? 'Update Homework' : 'Create Homework'}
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

