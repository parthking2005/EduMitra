'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { teachersAPI, batchesAPI, standardsAPI } from '@/lib/adminApi';
import { validators, formatPhoneInput, validateForm } from '@/lib/validation';

interface Teacher {
  id: number;
  name: string;
  email: string;
  phone: string;
  standard: string;
  subjects: string | string[];
  created_at: string;
}

interface Batch {
  id: number;
  name: string;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    standard: '',
    subjects: [] as string[],
    password: '',
    batch_ids: [] as number[],
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [standards, setStandards] = useState<string[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<string[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);

  useEffect(() => {
    fetchTeachers();
    fetchBatches();
    fetchStandards();
  }, [currentPage]);

  // Fetch subjects when standard changes
  useEffect(() => {
    if (formData.standard) {
      fetchSubjects(formData.standard);
    } else {
      setAvailableSubjects([]);
      setFormData((prev) => ({ ...prev, subjects: [] }));
    }
  }, [formData.standard]);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const response = await teachersAPI.getAll(currentPage, itemsPerPage);
      if (response?.success) {
        // Handle nested response structure: response.data.data.teachers or response.data.teachers
        const teachersData = response.data?.data?.teachers || response.data?.teachers || response.data;
        if (Array.isArray(teachersData)) {
          setTeachers(teachersData);
          // Set pagination info
          const total = response.data?.data?.count || response.data?.count || response.count || teachersData.length;
          setTotalItems(total);
          setTotalPages(Math.ceil(total / itemsPerPage));
        } else {
          setTeachers([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      } else {
        setTeachers([]);
        setTotalItems(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to fetch teachers');
      setTeachers([]);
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

  const fetchSubjects = async (standard: string) => {
    if (!standard) {
      setAvailableSubjects([]);
      return;
    }

    try {
      setLoadingSubjects(true);
      const response = await standardsAPI.getSubjects(standard);
      if (response?.success) {
        const subjectsData = response.data?.data?.subjects || response.data?.subjects || [];
        setAvailableSubjects(Array.isArray(subjectsData) ? subjectsData : []);
        // Reset selected subjects when standard changes
        setFormData((prev) => ({ ...prev, subjects: [] }));
      } else {
        setAvailableSubjects([]);
        toast.error(response?.message || 'Failed to fetch subjects');
      }
    } catch (error: any) {
      console.error('Failed to fetch subjects:', error);
      setAvailableSubjects([]);
      toast.error(error?.response?.data?.message || 'Failed to fetch subjects');
    } finally {
      setLoadingSubjects(false);
    }
  };

  const handleOpenModal = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      standard: '',
      subjects: [],
      password: '',
      batch_ids: [],
    });
    setShowPassword(false);
    setAvailableSubjects([]);
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubjectToggle = (subject: string) => {
    setFormData((prev) => {
      const currentSubjects = prev.subjects || [];
      const isSelected = currentSubjects.includes(subject);
      const newSubjects = isSelected
        ? currentSubjects.filter((s) => s !== subject)
        : [...currentSubjects, subject];
      
      // Clear error when subject is selected
      if (newSubjects.length > 0 && errors.subjects) {
        setErrors((prevErrors) => ({ ...prevErrors, subjects: '' }));
      }
      
      return { ...prev, subjects: newSubjects };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate subjects
    if (!formData.subjects || formData.subjects.length === 0) {
      setErrors((prev) => ({ ...prev, subjects: 'Please select at least one subject' }));
      toast.error('Please select at least one subject');
      return;
    }

    // Validate form
    const validationRules = {
      name: [validators.required, validators.name],
      email: [validators.required, validators.email],
      phone: [validators.required, validators.phone],
      standard: [validators.required],
      password: [validators.password],
    };

    const formErrors = validateForm(formData, validationRules);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      toast.error('Please fix the errors in the form');
      return;
    }

    setErrors({});

    try {
      const response = await teachersAPI.create({
        ...formData,
        subjects: formData.subjects, // Already an array
      });
      if (response?.success) {
        toast.success('Teacher created successfully');
        handleCloseModal();
        // Reset to first page and refresh
        setCurrentPage(1);
        fetchTeachers();
      } else {
        toast.error(response?.message || 'Failed to create teacher');
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to create teacher');
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'standard', label: 'Standard' },
    {
      key: 'subjects',
      label: 'Subjects',
      render: (teacher: Teacher) => {
        if (Array.isArray(teacher.subjects)) {
          return teacher.subjects.join(', ');
        }
        return teacher.subjects || 'N/A';
      },
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (teacher: Teacher) =>
        teacher?.created_at ? new Date(teacher.created_at).toLocaleDateString() : 'N/A',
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
                Teachers Management
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Create and manage teacher accounts
              </p>
            </div>
            <button
              onClick={handleOpenModal}
              className="flex items-center justify-center gap-2 h-12 px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">add</span>
              Add Teacher
            </button>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={teachers}
              keyExtractor={(teacher) => teacher.id}
              loading={loading}
              emptyMessage="No teachers found. Add your first teacher to get started."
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
          title="Create Teacher Account"
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                  Full Name *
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
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    if (errors.email) setErrors({ ...errors, email: '' });
                  }}
                  onBlur={() => {
                    const error = validators.email(formData.email);
                    if (error) setErrors({ ...errors, email: error });
                  }}
                  className={`w-full px-4 py-2 rounded-lg border ${
                    errors.email
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-slate-300 dark:border-slate-600'
                  } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                  required
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.email}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                  Phone *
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
                    const error = validators.phone(formData.phone);
                    if (error) setErrors({ ...errors, phone: error });
                  }}
                  placeholder="10 digit mobile number"
                  maxLength={10}
                  className={`w-full px-4 py-2 rounded-lg border ${
                    errors.phone
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-slate-300 dark:border-slate-600'
                  } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                  required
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
                  Standard *
                </label>
                <select
                  value={formData.standard}
                  onChange={(e) => {
                    setFormData({ ...formData, standard: e.target.value, subjects: [] });
                    if (errors.standard) setErrors({ ...errors, standard: '' });
                  }}
                  onBlur={() => {
                    const error = validators.required(formData.standard);
                    if (error) setErrors({ ...errors, standard: error });
                  }}
                  className={`w-full px-4 py-2 rounded-lg border ${
                    errors.standard
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-slate-300 dark:border-slate-600'
                  } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                  required
                >
                  <option value="">Select a standard</option>
                  {standards.map((standard) => (
                    <option key={standard} value={standard}>
                      {standard}
                    </option>
                  ))}
                </select>
                {errors.standard && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.standard}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                  Subjects * {formData.subjects.length > 0 && `(${formData.subjects.length} selected)`}
                </label>
                {!formData.standard ? (
                  <div className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    Please select a standard first
                  </div>
                ) : loadingSubjects ? (
                  <div className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                    Loading subjects...
                  </div>
                ) : availableSubjects.length === 0 ? (
                  <div className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    No subjects available for this standard
                  </div>
                ) : (
                  <div className={`max-h-48 overflow-y-auto border rounded-lg p-2 ${
                    errors.subjects
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-slate-300 dark:border-slate-600'
                  } bg-white dark:bg-slate-700`}>
                    {availableSubjects.map((subject) => (
                      <label
                        key={subject}
                        className="flex items-center gap-2 p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={formData.subjects.includes(subject)}
                          onChange={() => handleSubjectToggle(subject)}
                          className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                        />
                        <span className="text-sm text-slate-900 dark:text-white">
                          {subject}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                {errors.subjects && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.subjects}
                  </p>
                )}
                {!errors.subjects && formData.standard && formData.subjects.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Selected: {formData.subjects.join(', ')}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      if (errors.password) setErrors({ ...errors, password: '' });
                    }}
                    onBlur={() => {
                      const error = validators.password(formData.password);
                      if (error) setErrors({ ...errors, password: error });
                    }}
                    placeholder="Enter password (min 6 characters)"
                    className={`w-full px-4 py-2 pr-10 rounded-lg border ${
                      errors.password
                        ? 'border-red-500 dark:border-red-500'
                        : 'border-slate-300 dark:border-slate-600'
                    } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                  >
                    <span className="material-symbols-outlined text-xl">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.password}
                  </p>
                )}
                {!errors.password && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Teacher will use this password to login with their email
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                  Assign Batches (Optional)
                </label>
                <div className="max-h-40 overflow-y-auto border border-slate-300 dark:border-slate-600 rounded-lg p-2">
                  {batches.length > 0 ? (
                    batches.map((batch) => (
                      <label
                        key={batch.id}
                        className="flex items-center gap-2 p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={formData.batch_ids.includes(batch.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                batch_ids: [...formData.batch_ids, batch.id],
                              });
                            } else {
                              setFormData({
                                ...formData,
                                batch_ids: formData.batch_ids.filter(
                                  (id) => id !== batch.id
                                ),
                              });
                            }
                          }}
                          className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                        />
                        <span className="text-sm text-slate-900 dark:text-white">
                          {batch.name}
                        </span>
                      </label>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400 p-2">
                      No batches available
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
                >
                  Create Teacher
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

