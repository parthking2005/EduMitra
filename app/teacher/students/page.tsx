'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { teacherStudentsAPI, teacherBatchesAPI } from '@/lib/teacherApi';

interface Student {
  id: number;
  name: string;
  parent_name: string;
  parent_phone: string;
  email: string;
  batch_id: number;
  batch_name?: string;
  joining_date: string;
}

interface Batch {
  id: number;
  name: string;
}

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;
  const toast = useToast();

  useEffect(() => {
    fetchBatches();
  }, []);

  useEffect(() => {
    if (selectedBatch) {
      fetchStudents(parseInt(selectedBatch));
    } else {
      fetchAllStudents();
    }
  }, [selectedBatch, currentPage]);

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

  const fetchAllStudents = async () => {
    try {
      setLoading(true);
      const response = await teacherStudentsAPI.getMyStudents(currentPage, itemsPerPage);
      if (response?.success) {
        const studentsData = response.data?.students || [];
        const pagination = response.data?.pagination;
        
        if (Array.isArray(studentsData)) {
          setStudents(studentsData);
          
          if (pagination) {
            setTotalItems(pagination.total || studentsData.length);
            setTotalPages(pagination.totalPages || 1);
          } else {
            setTotalItems(studentsData.length);
            setTotalPages(Math.ceil(studentsData.length / itemsPerPage));
          }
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
      toast.error('Failed to fetch students');
      setStudents([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async (batchId: number) => {
    try {
      setLoading(true);
      const response = await teacherStudentsAPI.getMyStudents(currentPage, itemsPerPage, batchId);
      if (response?.success) {
        const studentsData = response.data?.students || [];
        const pagination = response.data?.pagination;
        
        if (Array.isArray(studentsData)) {
          setStudents(studentsData);
          
          if (pagination) {
            setTotalItems(pagination.total || studentsData.length);
            setTotalPages(pagination.totalPages || 1);
          } else {
            setTotalItems(studentsData.length);
            setTotalPages(Math.ceil(studentsData.length / itemsPerPage));
          }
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
      toast.error('Failed to fetch students');
      setStudents([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Student Name' },
    { key: 'parent_name', label: 'Parent Name' },
    { key: 'parent_phone', label: 'Parent Phone' },
    { key: 'email', label: 'Email' },
    {
      key: 'batch_name',
      label: 'Batch',
      render: (student: Student) => {
        const batch = batches.find((b) => b.id === student.batch_id);
        return batch?.name || 'N/A';
      },
    },
    {
      key: 'joining_date',
      label: 'Joining Date',
      render: (student: Student) =>
        student.joining_date
          ? new Date(student.joining_date).toLocaleDateString()
          : 'N/A',
    },
  ];

  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                My Students
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                View students assigned to your batches
              </p>
            </div>
            <div className="w-full sm:w-auto">
              <select
                value={selectedBatch}
                onChange={(e) => {
                  setSelectedBatch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-64 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
              >
                <option value="">All Batches</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm">
            <Table
              columns={columns}
              data={students}
              keyExtractor={(student) => student.id}
              loading={loading}
              emptyMessage="No students found in your batches."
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

