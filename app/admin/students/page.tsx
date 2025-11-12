'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { studentsAPI, batchesAPI, standardsAPI } from '@/lib/adminApi';
import { validators, formatPhoneInput, validateForm } from '@/lib/validation';

interface Student {
  id: number;
  name: string;
  email: string;
  phone: string;
  parent_phone: string;
  batch_id: number;
  batch_name?: string;
  standard?: string;
  enrollment_date: string;
}

interface Batch {
  id: number;
  name: string;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [standards, setStandards] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: '',
    parent_name: '',
    email: '',
    phone: '',
    parent_phone: '',
    batch_id: '',
    standard: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchStudents();
    fetchBatches();
    fetchStandards();
  }, [currentPage]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await studentsAPI.getAll(currentPage, itemsPerPage);
      if (response?.success) {
        const studentsData = response.data?.data?.students || response.data?.students || response.data;
        if (Array.isArray(studentsData)) {
          setStudents(studentsData);
          const total = response.data?.data?.count || response.data?.count || response.count || studentsData.length;
          setTotalItems(total);
          setTotalPages(Math.ceil(total / itemsPerPage));
        } else {
          setStudents([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      } else {
        setStudents([]);
        setTotalItems(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to fetch students');
      setStudents([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatches = async () => {
    try {
      // Fetch all batches for dropdown (no pagination)
      const response = await batchesAPI.getAll(1, 1000);
      if (response?.success) {
        const batchesData = response.data?.data?.batches || response.data?.batches || response.data;
        setBatches(Array.isArray(batchesData) ? batchesData : []);
      } else {
        setBatches([]);
      }
    } catch (error: any) {
      console.error('Failed to fetch batches:', error);
      setBatches([]);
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

  const handleOpenModal = (student?: Student) => {
    if (student) {
      setEditingStudent(student);
      setFormData({
        name: student.name,
        parent_name: student.parent_name || '',
        email: student.email,
        phone: student.phone || '',
        parent_phone: student.parent_phone,
        batch_id: student.batch_id.toString(),
        standard: student.standard || '',
      });
    } else {
      setEditingStudent(null);
      setFormData({
        name: '',
        parent_name: '',
        email: '',
        phone: '',
        parent_phone: '',
        batch_id: '',
        standard: '',
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
    setFormData({
      name: '',
      parent_name: '',
      email: '',
      phone: '',
      parent_phone: '',
      batch_id: '',
      standard: '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    const validationRules = {
      name: [validators.required, validators.name],
      parent_name: [validators.required, validators.name],
      email: [validators.email],
      phone: [validators.phone],
      parent_phone: [validators.required, validators.phone],
      batch_id: [validators.required],
    };

    const formErrors = validateForm(formData, validationRules);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      toast.error('Please fix the errors in the form');
      return;
    }

    setErrors({});

    try {
      if (editingStudent) {
        const response = await studentsAPI.update(editingStudent.id, {
          name: formData.name,
          parentName: formData.parent_name,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          parentPhone: formData.parent_phone,
          batchId: parseInt(formData.batch_id),
          standard: formData.standard || undefined,
        });
        if (response?.success) {
          toast.success('Student updated successfully');
          handleCloseModal();
          setCurrentPage(1);
          fetchStudents();
        } else {
          toast.error(response?.message || 'Failed to update student');
        }
      } else {
        const response = await studentsAPI.create({
          name: formData.name,
          parentName: formData.parent_name,
          parentPhone: formData.parent_phone,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          batchId: parseInt(formData.batch_id),
          standard: formData.standard || undefined,
        });
        if (response?.success) {
          toast.success('Student added successfully');
          handleCloseModal();
          setCurrentPage(1);
          fetchStudents();
        } else {
          toast.error(response?.message || 'Failed to create student');
        }
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Failed to save student'
      );
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this student?')) return;
    try {
      await studentsAPI.delete(id);
      toast.success('Student deleted successfully');
      setCurrentPage(1);
      fetchStudents();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || 'Failed to delete student'
      );
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    {
      key: 'batch_name',
      label: 'Batch',
      render: (student: Student) =>
        student?.batch_name || (student?.batch_id ? `Batch ${student.batch_id}` : 'N/A'),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (student: Student) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleOpenModal(student)}
            className="text-primary hover:text-primary/80 transition-colors"
          >
            <span className="material-symbols-outlined text-xl">edit</span>
          </button>
          <button
            onClick={() => handleDelete(student.id)}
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
                Students Management
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Manage student records and enrollments
              </p>
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center justify-center gap-2 h-12 px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">add</span>
              Add Student
            </button>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={students}
              keyExtractor={(student) => student.id}
              loading={loading}
              emptyMessage="No students found. Add your first student to get started."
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
          title={editingStudent ? 'Edit Student' : 'Add New Student'}
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Student Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (errors.name) setErrors({ ...errors, name: '' });
                }}
                onBlur={() => {
                  const error = validators.name(formData.name);
                  if (error) setErrors({ ...errors, name: error });
                }}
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
                Parent Name *
              </label>
              <input
                type="text"
                value={formData.parent_name}
                onChange={(e) => {
                  setFormData({ ...formData, parent_name: e.target.value });
                  if (errors.parent_name) setErrors({ ...errors, parent_name: '' });
                }}
                onBlur={() => {
                  const error = validators.name(formData.parent_name);
                  if (error) setErrors({ ...errors, parent_name: error });
                }}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.parent_name
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                required
                maxLength={100}
              />
              {errors.parent_name && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.parent_name}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Email (Optional)
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (errors.email) setErrors({ ...errors, email: '' });
                }}
                onBlur={() => {
                  if (formData.email) {
                    const error = validators.email(formData.email);
                    if (error) setErrors({ ...errors, email: error });
                  }
                }}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.email
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.email}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Phone (Optional)
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => {
                  const formatted = formatPhoneInput(e.target.value);
                  setFormData({ ...formData, phone: formatted });
                  if (errors.phone) setErrors({ ...errors, phone: '' });
                }}
                onBlur={() => {
                  if (formData.phone) {
                    const error = validators.phone(formData.phone);
                    if (error) setErrors({ ...errors, phone: error });
                  }
                }}
                placeholder="10 digit mobile number"
                maxLength={10}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.phone
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
              />
              {errors.phone && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.phone}
                </p>
              )}
              {!errors.phone && formData.phone && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {formData.phone.length}/10 digits
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Parent Phone *
              </label>
              <input
                type="tel"
                value={formData.parent_phone}
                onChange={(e) => {
                  const formatted = formatPhoneInput(e.target.value);
                  setFormData({ ...formData, parent_phone: formatted });
                  if (errors.parent_phone) setErrors({ ...errors, parent_phone: '' });
                }}
                onBlur={() => {
                  const error = validators.phone(formData.parent_phone);
                  if (error) setErrors({ ...errors, parent_phone: error });
                }}
                placeholder="10 digit mobile number"
                maxLength={10}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.parent_phone
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                required
              />
              {errors.parent_phone && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.parent_phone}
                </p>
              )}
              {!errors.parent_phone && formData.parent_phone && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {formData.parent_phone.length}/10 digits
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
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                {editingStudent ? 'Update' : 'Add'} Student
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

