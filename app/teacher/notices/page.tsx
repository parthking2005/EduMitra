'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { teacherHomeworkAPI, teacherBatchesAPI, teacherStudentsAPI } from '@/lib/teacherApi';

interface Notice {
  id: number;
  batch_id: number;
  batch_name: string;
  title: string;
  description: string;
  sent_on: string;
  created_at: string;
}

interface Batch {
  id: number;
  name: string;
}

interface Student {
  id: number;
  name: string;
  parent_name: string;
}

export default function TeacherNoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;
  const toast = useToast();

  const [formData, setFormData] = useState({
    batchId: '',
    title: '',
    description: '',
    recipientType: 'all' as 'all' | 'selected',
    selectedStudentIds: [] as number[],
  });
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    fetchNotices();
    fetchBatches();
  }, [currentPage]);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      const response = await teacherHomeworkAPI.getMyHomework('notice', currentPage, itemsPerPage);
      if (response?.success) {
        const noticesData = response.data?.homework || [];
        const pagination = response.data?.pagination;
        
        if (Array.isArray(noticesData)) {
          setNotices(noticesData);
          
          if (pagination) {
            setTotalItems(pagination.total || noticesData.length);
            setTotalPages(pagination.totalPages || 1);
          } else {
            setTotalItems(noticesData.length);
            setTotalPages(Math.ceil(noticesData.length / itemsPerPage));
          }
        } else {
          setNotices([]);
          setTotalItems(0);
          setTotalPages(1);
        }
      } else {
        setNotices([]);
        setTotalItems(0);
        setTotalPages(1);
      }
    } catch (error: any) {
      toast.error('Failed to fetch notices');
      setNotices([]);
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
      }
    } catch (error: any) {
      console.error('Failed to fetch batches:', error);
    }
  };

  const fetchStudents = async (batchId: number) => {
    if (!batchId) {
      setStudents([]);
      return;
    }
    try {
      setLoadingStudents(true);
      let allStudents: Student[] = [];
      let page = 1;
      const limit = 100; // Maximum allowed by API
      let hasMore = true;

      // Fetch all students with pagination
      while (hasMore) {
        const response = await teacherStudentsAPI.getMyStudents(page, limit, batchId);
        if (response?.success && Array.isArray(response.data?.students)) {
          allStudents = [...allStudents, ...response.data.students];
          const total = response.data?.pagination?.total || 0;
          const totalPages = response.data?.pagination?.totalPages || 1;
          
          // Check if there are more pages
          if (page >= totalPages || allStudents.length >= total) {
            hasMore = false;
          } else {
            page++;
          }
        } else {
          hasMore = false;
        }
      }

      setStudents(allStudents);
    } catch (error: any) {
      console.error('Failed to fetch students:', error);
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleOpenModal = (notice?: Notice) => {
    if (notice) {
      setEditingNotice(notice);
      setFormData({
        batchId: notice.batch_id.toString(),
        title: notice.title,
        description: notice.description,
        recipientType: 'all',
        selectedStudentIds: [],
      });
    } else {
      setEditingNotice(null);
      setFormData({
        batchId: '',
        title: '',
        description: '',
        recipientType: 'all',
        selectedStudentIds: [],
      });
    }
    setStudents([]);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate that at least one student is selected if "selected" is chosen
    if (!editingNotice && formData.recipientType === 'selected' && formData.selectedStudentIds.length === 0) {
      toast.error('Please select at least one student');
      return;
    }

    try {
      if (editingNotice) {
        const response = await teacherHomeworkAPI.update(editingNotice.id, {
          title: formData.title,
          description: formData.description,
        });
        if (response?.success) {
          toast.success('Notice updated successfully');
          handleCloseModal();
          setCurrentPage(1);
          fetchNotices();
        } else {
          toast.error(response?.message || 'Failed to update notice');
        }
      } else {
        const requestData: any = {
          batchId: parseInt(formData.batchId),
          title: formData.title,
          description: formData.description,
        };

        // Include studentIds only if "selected" is chosen and students are selected
        if (formData.recipientType === 'selected' && formData.selectedStudentIds.length > 0) {
          requestData.studentIds = formData.selectedStudentIds;
        }

        const response = await teacherHomeworkAPI.createNotice(requestData);
        if (response?.success) {
          toast.success('Notice created successfully');
          handleCloseModal();
          setCurrentPage(1);
          fetchNotices();
        } else {
          toast.error(response?.message || 'Failed to create notice');
        }
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Failed to save notice'
      );
    }
  };

  const columns = [
    { key: 'title', label: 'Title' },
    { key: 'batch_name', label: 'Batch' },
    {
      key: 'description',
      label: 'Description',
      render: (notice: Notice) => (
        <div className="max-w-xs truncate">{notice?.description || 'N/A'}</div>
      ),
    },
    {
      key: 'sent_on',
      label: 'Sent On',
      render: (notice: Notice) =>
        notice?.sent_on
          ? new Date(notice.sent_on).toLocaleDateString()
          : 'N/A',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (notice: Notice) => (
        <button
          onClick={() => handleOpenModal(notice)}
          className="text-primary hover:underline text-sm font-medium"
        >
          Edit
        </button>
      ),
    },
  ];

  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                General Notices
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Create and manage general notices for your batches
              </p>
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center justify-center gap-2 h-12 px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
            >
              <span className="material-symbols-outlined">add</span>
              Create Notice
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={notices}
              keyExtractor={(notice) => notice.id}
              loading={loading}
              emptyMessage="No notices found. Create your first notice to get started."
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
          title={editingNotice ? 'Edit Notice' : 'Create Notice'}
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {!editingNotice && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                    Batch *
                  </label>
                  <select
                    value={formData.batchId}
                    onChange={(e) => {
                      const batchId = e.target.value;
                      setFormData({ 
                        ...formData, 
                        batchId,
                        selectedStudentIds: [],
                        recipientType: 'all',
                      });
                      if (batchId) {
                        fetchStudents(parseInt(batchId));
                      } else {
                        setStudents([]);
                      }
                    }}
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
                {formData.batchId && (
                  <div>
                    <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                      Recipients *
                    </label>
                    <div className="space-y-3">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="radio"
                          name="recipientType"
                          value="all"
                          checked={formData.recipientType === 'all'}
                          onChange={(e) =>
                            setFormData({ 
                              ...formData, 
                              recipientType: 'all',
                              selectedStudentIds: [],
                            })
                          }
                          className="w-4 h-4 text-primary focus:ring-primary"
                        />
                        <span className="text-slate-900 dark:text-white">
                          All students in batch
                        </span>
                      </label>
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="radio"
                          name="recipientType"
                          value="selected"
                          checked={formData.recipientType === 'selected'}
                          onChange={(e) =>
                            setFormData({ 
                              ...formData, 
                              recipientType: 'selected',
                            })
                          }
                          className="w-4 h-4 text-primary focus:ring-primary"
                        />
                        <span className="text-slate-900 dark:text-white">
                          Select specific students
                        </span>
                      </label>
                    </div>
                    {formData.recipientType === 'selected' && (
                      <div className="mt-3">
                        {loadingStudents ? (
                          <div className="text-sm text-slate-600 dark:text-slate-400">
                            Loading students...
                          </div>
                        ) : students.length === 0 ? (
                          <div className="text-sm text-slate-600 dark:text-slate-400">
                            No students found in this batch
                          </div>
                        ) : (
                          <select
                            multiple
                            value={formData.selectedStudentIds.map(String)}
                            onChange={(e) => {
                              const selectedIds = Array.from(e.target.selectedOptions, option =>
                                parseInt(option.value)
                              );
                              setFormData({ 
                                ...formData, 
                                selectedStudentIds: selectedIds,
                              });
                            }}
                            className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary min-h-[120px]"
                            required={formData.recipientType === 'selected'}
                          >
                            {students.map((student) => (
                              <option key={student.id} value={student.id}>
                                {student.name} {student.parent_name ? `(${student.parent_name})` : ''}
                              </option>
                            ))}
                          </select>
                        )}
                        {formData.recipientType === 'selected' && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {formData.selectedStudentIds.length > 0 
                              ? `${formData.selectedStudentIds.length} student(s) selected. Hold Ctrl/Cmd to select multiple.`
                              : 'Hold Ctrl/Cmd to select multiple students.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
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
                placeholder="e.g., Parent-Teacher Meeting"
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
                placeholder="Enter notice description..."
                rows={4}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
                required
              />
            </div>
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="flex-1 h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                {editingNotice ? 'Update Notice' : 'Create Notice'}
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

