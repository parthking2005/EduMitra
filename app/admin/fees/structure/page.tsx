'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Modal from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { feeStructureAPI } from '@/lib/adminApi';
import { validators, validateForm } from '@/lib/validation';

interface FeeStructure {
  id: number;
  standard: string;
  amount: number;
  semester: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const STANDARDS = Array.from({ length: 12 }, (_, i) => (i + 1).toString());
const SEMESTERS = ['1st Semester', '2nd Semester', 'Annual'];

export default function FeeStructurePage() {
  const [feeStructures, setFeeStructures] = useState<Record<string, FeeStructure[]>>({});
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStructure, setEditingStructure] = useState<FeeStructure | null>(null);
  const [selectedStandard, setSelectedStandard] = useState<string>('');
  const toast = useToast();

  const [formData, setFormData] = useState({
    standard: '',
    amount: '',
    semester: '',
    description: '',
    is_active: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchFeeStructures();
  }, []);

  const fetchFeeStructures = async () => {
    try {
      setLoading(true);
      const response = await feeStructureAPI.getAll();
      if (response?.success) {
        const structures = response.data?.feeStructures || response.data || [];
        
        // Group by standard
        const grouped: Record<string, FeeStructure[]> = {};
        STANDARDS.forEach((std) => {
          grouped[std] = structures.filter((s: FeeStructure) => s.standard === std);
        });
        
        setFeeStructures(grouped);
      } else {
        setFeeStructures({});
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to fetch fee structures');
      setFeeStructures({});
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (standard?: string, structure?: FeeStructure) => {
    if (structure) {
      setEditingStructure(structure);
      setFormData({
        standard: structure.standard,
        amount: structure.amount.toString(),
        semester: structure.semester,
        description: structure.description || '',
        is_active: structure.is_active,
      });
      setSelectedStandard(structure.standard);
    } else {
      setEditingStructure(null);
      setFormData({
        standard: standard || '',
        amount: '',
        semester: '',
        description: '',
        is_active: true,
      });
      setSelectedStandard(standard || '');
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStructure(null);
    setFormData({
      standard: '',
      amount: '',
      semester: '',
      description: '',
      is_active: true,
    });
    setSelectedStandard('');
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form
    const validationRules = {
      standard: [validators.required],
      amount: [validators.required, validators.positiveNumber],
      semester: [validators.required],
      description: [],
    };

    const formErrors = validateForm(formData, validationRules);
    
    // Validate standard is 1-12
    const standardNum = parseInt(formData.standard);
    if (isNaN(standardNum) || standardNum < 1 || standardNum > 12) {
      formErrors.standard = 'Standard must be between 1 and 12';
    }

    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      toast.error('Please fix the errors in the form');
      return;
    }

    setErrors({});

    try {
      if (editingStructure) {
        const response = await feeStructureAPI.update(editingStructure.id, {
          standard: formData.standard,
          amount: parseFloat(formData.amount),
          semester: formData.semester,
          description: formData.description || null,
          is_active: formData.is_active,
        });
        if (response?.success) {
          toast.success('Fee structure updated successfully');
          handleCloseModal();
          fetchFeeStructures();
        } else {
          toast.error(response?.message || 'Failed to update fee structure');
        }
      } else {
        const response = await feeStructureAPI.create({
          standard: formData.standard,
          amount: parseFloat(formData.amount),
          semester: formData.semester,
          description: formData.description || null,
          is_active: formData.is_active,
        });
        if (response?.success) {
          toast.success('Fee structure created successfully');
          handleCloseModal();
          fetchFeeStructures();
        } else {
          toast.error(response?.message || 'Failed to create fee structure');
        }
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Failed to save fee structure'
      );
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this fee structure?')) return;
    try {
      await feeStructureAPI.delete(id);
      toast.success('Fee structure deleted successfully');
      fetchFeeStructures();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || 'Failed to delete fee structure'
      );
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Fee Structure Management
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Set and manage required fees for each standard (1-12)
              </p>
            </div>
          </div>

          {/* Fee Structures by Standard */}
          {loading ? (
            <div className="text-center py-12 text-slate-500 dark:text-slate-400">
              Loading fee structures...
            </div>
          ) : (
            <div className="space-y-6">
              {STANDARDS.map((standard) => {
                const structures = feeStructures[standard] || [];
                return (
                  <div
                    key={standard}
                    className="bg-white dark:bg-slate-900 rounded-xl shadow-sm p-6"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                        Standard {standard}
                      </h2>
                      <button
                        onClick={() => handleOpenModal(standard)}
                        className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                      >
                        <span className="material-symbols-outlined text-lg">
                          add
                        </span>
                        Add Fee Structure
                      </button>
                    </div>

                    {structures.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No fee structure set for this standard
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700">
                              <th className="text-left py-3 px-4 text-sm font-medium text-slate-900 dark:text-white">
                                Semester
                              </th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-slate-900 dark:text-white">
                                Amount
                              </th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-slate-900 dark:text-white">
                                Description
                              </th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-slate-900 dark:text-white">
                                Status
                              </th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-slate-900 dark:text-white">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {structures.map((structure) => (
                              <tr
                                key={structure.id}
                                className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                              >
                                <td className="py-3 px-4 text-sm text-slate-900 dark:text-white">
                                  {structure.semester}
                                </td>
                                <td className="py-3 px-4 text-sm text-slate-900 dark:text-white">
                                  ₹{structure.amount.toLocaleString()}
                                </td>
                                <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                                  {structure.description || 'N/A'}
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                      structure.is_active
                                        ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400'
                                        : 'bg-gray-100 dark:bg-gray-900/20 text-gray-800 dark:text-gray-400'
                                    }`}
                                  >
                                    {structure.is_active ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleOpenModal(standard, structure)}
                                      className="text-primary hover:text-primary/80 transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-xl">
                                        edit
                                      </span>
                                    </button>
                                    <button
                                      onClick={() => handleDelete(structure.id)}
                                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-xl">
                                        delete
                                      </span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add/Edit Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={editingStructure ? 'Edit Fee Structure' : 'Add Fee Structure'}
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Standard *
              </label>
              <select
                value={formData.standard}
                onChange={(e) => {
                  setFormData({ ...formData, standard: e.target.value });
                  if (errors.standard) setErrors({ ...errors, standard: '' });
                }}
                disabled={!!editingStructure}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.standard
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:cursor-not-allowed`}
                required
              >
                <option value="">Select standard</option>
                {STANDARDS.map((std) => (
                  <option key={std} value={std}>
                    Standard {std}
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
                Semester *
              </label>
              <select
                value={formData.semester}
                onChange={(e) => {
                  setFormData({ ...formData, semester: e.target.value });
                  if (errors.semester) setErrors({ ...errors, semester: '' });
                }}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.semester
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                required
              >
                <option value="">Select semester</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
              {errors.semester && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.semester}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => {
                  setFormData({ ...formData, amount: e.target.value });
                  if (errors.amount) setErrors({ ...errors, amount: '' });
                }}
                onBlur={() => {
                  const error = validators.positiveNumber(formData.amount);
                  if (error) setErrors({ ...errors, amount: error });
                }}
                placeholder="Enter amount"
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.amount
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-slate-300 dark:border-slate-600'
                } bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary`}
                required
              />
              {errors.amount && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.amount}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Description (Optional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => {
                  setFormData({ ...formData, description: e.target.value });
                }}
                rows={3}
                placeholder="Enter description"
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
              />
            </div>

            <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) =>
                  setFormData({ ...formData, is_active: e.target.checked })
                }
                className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
              />
              <label
                htmlFor="is_active"
                className="text-sm font-medium text-slate-900 dark:text-white"
              >
                Active (inactive structures won't be used for new fees)
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                {editingStructure ? 'Update' : 'Create'} Fee Structure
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

