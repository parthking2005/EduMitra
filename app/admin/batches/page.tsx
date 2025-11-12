'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { batchesAPI, teachersAPI, standardsAPI } from '@/lib/adminApi';
import { validators, validateForm } from '@/lib/validation';

interface Batch {
  id: number;
  name: string;
  teacher_id: number | null;
  teacher_name?: string;
  standard?: string | null;
  teachers?: Array<{ id: number; name: string }>;
  start_time: string | null;
  end_time: string | null;
  days_of_week: string[] | null;
  student_count?: number;
}

interface Teacher {
  id: number;
  name: string;
  email: string;
  standard?: string;
}

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [standards, setStandards] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;
  const toast = useToast();

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const [formData, setFormData] = useState({
    name: '',
    standard: '',
    teacherIds: [] as number[],
    startTime: '',
    endTime: '',
    daysOfWeek: [] as string[],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchBatches();
    fetchTeachers();
    fetchStandards();
  }, [currentPage]);

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const response = await batchesAPI.getAll(currentPage, itemsPerPage);
      if (response?.success) {
        const batchesData = response.data?.data?.batches || response.data?.batches || response.data;
        if (Array.isArray(batchesData)) {
          setBatches(batchesData);
          const total = response.data?.data?.count || response.data?.count || response.count || batchesData.length;
          setTotalItems(total);
          setTotalPages(Math.ceil(total / itemsPerPage));
        } else {
          setBatches([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      } else {
        setBatches([]);
        setTotalItems(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to fetch batches');
      setBatches([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const response = await teachersAPI.getAll(1, 1000);
      if (response?.success) {
        const teachersData = response.data?.data?.teachers || response.data?.teachers || response.data;
        setTeachers(Array.isArray(teachersData) ? teachersData : []);
      } else {
        setTeachers([]);
      }
    } catch (error: any) {
      console.error('Failed to fetch teachers:', error);
      setTeachers([]);
    }
  };

  const fetchStandards = async () => {
    try {
      const response = await standardsAPI.getAll();
      if (response?.success) {
        const standardsData = response.data?.data?.standards || response.data?.standards || response.data;
        setStandards(Array.isArray(standardsData) ? standardsData : []);
      } else {
        setStandards([]);
      }
    } catch (error: any) {
      console.error('Failed to fetch standards:', error);
      setStandards([]);
    }
  };

  const handleOpenModal = (batch?: Batch) => {
    if (batch) {
      setEditingBatch(batch);
      setFormData({
        name: batch.name,
        standard: batch.standard || '',
        teacherIds: batch.teachers?.map(t => t.id) || [],
        startTime: batch.start_time || '',
        endTime: batch.end_time || '',
        daysOfWeek: batch.days_of_week || [],
      });
    } else {
      setEditingBatch(null);
      setFormData({
        name: '',
        standard: '',
        teacherIds: [],
        startTime: '',
        endTime: '',
        daysOfWeek: [],
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBatch(null);
    setFormData({
      name: '',
      standard: '',
      teacherIds: [],
      startTime: '',
      endTime: '',
      daysOfWeek: [],
    });
    setErrors({});
  };

  const validateBatchForm = (): boolean => {
    const validationRules: Record<string, Array<(value: any) => string | null>> = {
      name: [
        validators.required,
        (value: string) => {
          if (value.length < 2) return 'Batch name must be at least 2 characters';
          if (value.length > 100) return 'Batch name must not exceed 100 characters';
          return null;
        },
      ],
      startTime: [
        (value: string) => {
          if (!value) return null; // Optional
          const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
          if (!timeRegex.test(value)) {
            return 'Start time must be in HH:MM format (24-hour)';
          }
          return null;
        },
      ],
      endTime: [
        (value: string) => {
          if (!value) return null; // Optional
          const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
          if (!timeRegex.test(value)) {
            return 'End time must be in HH:MM format (24-hour)';
          }
          // Validate end time is after start time if both are provided
          if (formData.startTime && value) {
            const start = new Date(`2000-01-01T${formData.startTime}`);
            const end = new Date(`2000-01-01T${value}`);
            if (end <= start) {
              return 'End time must be after start time';
            }
          }
          return null;
        },
      ],
    };

    const formErrors = validateForm(formData, validationRules);
    setErrors(formErrors);

    if (Object.keys(formErrors).length > 0) {
      toast.error('Please fix the errors in the form');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Client-side validation
    if (!validateBatchForm()) {
      return;
    }

    try {
      const submitData = {
        name: formData.name.trim(),
        standard: formData.standard || null,
        teacherIds: formData.teacherIds.length > 0 ? formData.teacherIds : [],
        startTime: formData.startTime || null,
        endTime: formData.endTime || null,
        daysOfWeek: formData.daysOfWeek.length > 0 ? formData.daysOfWeek : null,
      };

      if (editingBatch) {
        const response = await batchesAPI.update(editingBatch.id, submitData);
        if (response?.success) {
          toast.success('Batch updated successfully');
          handleCloseModal();
          setCurrentPage(1);
          fetchBatches();
        } else {
          // Handle validation errors from backend
          if (response?.errors && Array.isArray(response.errors)) {
            const backendErrors: Record<string, string> = {};
            response.errors.forEach((err: any) => {
              if (err.path) {
                backendErrors[err.path] = err.msg || err.message;
              }
            });
            setErrors(backendErrors);
            toast.error(response?.message || 'Validation failed');
          } else {
            toast.error(response?.message || 'Failed to update batch');
          }
        }
      } else {
        const response = await batchesAPI.create(submitData);
        if (response?.success) {
          toast.success('Batch created successfully');
          handleCloseModal();
          setCurrentPage(1);
          fetchBatches();
        } else {
          // Handle validation errors from backend
          if (response?.errors && Array.isArray(response.errors)) {
            const backendErrors: Record<string, string> = {};
            response.errors.forEach((err: any) => {
              if (err.path) {
                backendErrors[err.path] = err.msg || err.message;
              }
            });
            setErrors(backendErrors);
            toast.error(response?.message || 'Validation failed');
          } else {
            toast.error(response?.message || 'Failed to create batch');
          }
        }
      }
    } catch (error: any) {
      // Handle API error responses
      if (error?.response?.data) {
        const errorData = error.response.data;
        if (errorData.errors && Array.isArray(errorData.errors)) {
          const backendErrors: Record<string, string> = {};
          errorData.errors.forEach((err: any) => {
            if (err.path) {
              backendErrors[err.path] = err.msg || err.message;
            }
          });
          setErrors(backendErrors);
          toast.error(errorData.message || 'Validation failed');
        } else {
          toast.error(errorData.message || 'Failed to save batch');
        }
      } else {
        toast.error('Failed to save batch. Please try again.');
      }
    }
  };

  const toggleDay = (day: string) => {
    setFormData({
      ...formData,
      daysOfWeek: formData.daysOfWeek.includes(day)
        ? formData.daysOfWeek.filter(d => d !== day)
        : [...formData.daysOfWeek, day],
    });
  };

  const toggleTeacher = (teacherId: number) => {
    setFormData({
      ...formData,
      teacherIds: formData.teacherIds.includes(teacherId)
        ? formData.teacherIds.filter(id => id !== teacherId)
        : [...formData.teacherIds, teacherId],
    });
  };

  const formatSchedule = (batch: Batch) => {
    const parts = [];
    if (batch.start_time && batch.end_time) {
      parts.push(`${batch.start_time} - ${batch.end_time}`);
    }
    if (batch.days_of_week && batch.days_of_week.length > 0) {
      const days = batch.days_of_week.map(d => d.substring(0, 3)).join(', ');
      parts.push(days);
    }
    return parts.length > 0 ? parts.join(' | ') : 'Not set';
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this batch?')) return;
    try {
      await batchesAPI.delete(id);
      toast.success('Batch deleted successfully');
      setCurrentPage(1);
      fetchBatches();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete batch');
    }
  };

  const columns = [
    { key: 'name', label: 'Batch Name' },
    {
      key: 'teachers',
      label: 'Teachers',
      render: (batch: Batch) => {
        if (batch.teachers && batch.teachers.length > 0) {
          return batch.teachers.map(t => t.name).join(', ');
        }
        return batch?.teacher_name || 'Not assigned';
      },
    },
    {
      key: 'standard',
      label: 'Standard',
      render: (batch: Batch) => batch?.standard || 'N/A',
    },
    {
      key: 'schedule',
      label: 'Schedule',
      render: (batch: Batch) => formatSchedule(batch),
    },
    {
      key: 'student_count',
      label: 'Students',
      render: (batch: Batch) => batch?.student_count ?? 0,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (batch: Batch) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleOpenModal(batch)}
            className="text-primary hover:text-primary/80 transition-colors"
          >
            <span className="material-symbols-outlined text-xl">edit</span>
          </button>
          <button
            onClick={() => handleDelete(batch.id)}
            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 transition-colors"
          >
            <span className="material-symbols-outlined text-xl">delete</span>
          </button>
        </div>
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
                Batches Management
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Manage class batches and schedules
              </p>
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center justify-center gap-2 h-12 px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">add</span>
              Create Batch
            </button>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={batches}
              keyExtractor={(batch) => batch.id}
              loading={loading}
              emptyMessage="No batches found. Create your first batch to get started."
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

        {/* Add/Edit Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={editingBatch ? 'Edit Batch' : 'Create New Batch'}
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Batch Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (errors.name) setErrors({ ...errors, name: '' });
                }}
                onBlur={() => {
                  const error = validators.required(formData.name) || 
                    (formData.name.length < 2 ? 'Batch name must be at least 2 characters' : null) ||
                    (formData.name.length > 100 ? 'Batch name must not exceed 100 characters' : null);
                  if (error) setErrors({ ...errors, name: error });
                }}
                placeholder="e.g., Grade 10 - Morning Batch"
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.name
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                required
                maxLength={100}
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.name}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Standard
              </label>
              <select
                value={formData.standard}
                onChange={(e) =>
                  setFormData({ ...formData, standard: e.target.value })
                }
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
              >
                <option value="">Select a standard</option>
                {standards.map((standard) => (
                  <option key={standard} value={standard}>
                    {standard}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Teachers
              </label>
              <div className="max-h-48 overflow-y-auto border border-slate-300 dark:border-slate-600 rounded-lg p-2 bg-white dark:bg-slate-700">
                {teachers.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 p-2">
                    No teachers available
                  </p>
                ) : (
                  teachers.map((teacher) => (
                    <label
                      key={teacher.id}
                      className="flex items-center gap-2 p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.teacherIds.includes(teacher.id)}
                        onChange={() => toggleTeacher(teacher.id)}
                        className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                      />
                      <span className="text-sm text-slate-900 dark:text-white">
                        {teacher.name} {teacher.standard ? `(${teacher.standard})` : ''}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                  Start Time
                </label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => {
                    setFormData({ ...formData, startTime: e.target.value });
                    if (errors.startTime) setErrors({ ...errors, startTime: '' });
                    // Clear endTime error if startTime changes
                    if (errors.endTime && formData.endTime) {
                      const end = new Date(`2000-01-01T${formData.endTime}`);
                      const start = new Date(`2000-01-01T${e.target.value}`);
                      if (end > start) {
                        setErrors({ ...errors, endTime: '' });
                      }
                    }
                  }}
                  onBlur={() => {
                    if (formData.startTime) {
                      const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
                      if (!timeRegex.test(formData.startTime)) {
                        setErrors({ ...errors, startTime: 'Start time must be in HH:MM format (24-hour)' });
                      } else if (formData.endTime) {
                        const start = new Date(`2000-01-01T${formData.startTime}`);
                        const end = new Date(`2000-01-01T${formData.endTime}`);
                        if (end <= start) {
                          setErrors({ ...errors, endTime: 'End time must be after start time' });
                        }
                      }
                    }
                  }}
                  className={`w-full px-4 py-2 rounded-lg border ${
                    errors.startTime
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-slate-300 dark:border-slate-600'
                  } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                />
                {errors.startTime && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.startTime}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                  End Time
                </label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => {
                    setFormData({ ...formData, endTime: e.target.value });
                    if (errors.endTime) setErrors({ ...errors, endTime: '' });
                  }}
                  onBlur={() => {
                    if (formData.endTime) {
                      const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
                      if (!timeRegex.test(formData.endTime)) {
                        setErrors({ ...errors, endTime: 'End time must be in HH:MM format (24-hour)' });
                      } else if (formData.startTime) {
                        const start = new Date(`2000-01-01T${formData.startTime}`);
                        const end = new Date(`2000-01-01T${formData.endTime}`);
                        if (end <= start) {
                          setErrors({ ...errors, endTime: 'End time must be after start time' });
                        }
                      }
                    }
                  }}
                  className={`w-full px-4 py-2 rounded-lg border ${
                    errors.endTime
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-slate-300 dark:border-slate-600'
                  } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                />
                {errors.endTime && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.endTime}
                  </p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Days of Week
              </label>
              <div className="grid grid-cols-4 gap-2">
                {daysOfWeek.map((day) => (
                  <label
                    key={day}
                    className="flex items-center gap-2 p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={formData.daysOfWeek.includes(day)}
                      onChange={() => toggleDay(day)}
                      className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                    />
                    <span className="text-sm text-slate-900 dark:text-white">
                      {day.substring(0, 3)}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                {editingBatch ? 'Update' : 'Create'} Batch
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

