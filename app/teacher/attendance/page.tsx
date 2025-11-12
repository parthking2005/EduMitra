'use client';

import { useEffect, useState, useMemo } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/DashboardLayout';
import { useToast } from '@/components/ui/Toast';
import { teacherBatchesAPI, teacherAttendanceAPI, teacherStudentsAPI } from '@/lib/teacherApi';
import Table from '@/components/ui/Table';
import Pagination from '@/components/ui/Pagination';

interface Batch {
  id: number;
  name: string;
}

interface Student {
  id: number;
  name: string;
  present: boolean;
  attendanceId?: number;
  status?: 'present' | 'absent';
}

export default function TeacherAttendancePage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const toast = useToast();

  // Get today's date in YYYY-MM-DD format
  const today = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Check if selected date is today
  const isToday = useMemo(() => selectedDate === today, [selectedDate, today]);

  // Check if selected date is in the past
  const isPastDate = useMemo(() => {
    const selected = new Date(selectedDate);
    const todayDate = new Date(today);
    return selected < todayDate;
  }, [selectedDate, today]);

  useEffect(() => {
    fetchBatches();
  }, []);

  useEffect(() => {
    if (selectedBatch && selectedDate) {
      fetchAttendance();
      setCurrentPage(1); // Reset pagination when batch or date changes
    }
  }, [selectedBatch, selectedDate]);

  const fetchBatches = async () => {
    try {
      const response = await teacherBatchesAPI.getMyBatches();
      if (response?.success && Array.isArray(response.data?.batches)) {
        setBatches(response.data.batches);
      } else {
        setBatches([]);
      }
    } catch (error: any) {
      toast.error('Failed to fetch batches');
      setBatches([]);
    }
  };

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const batchId = parseInt(selectedBatch);
      
      // Always fetch students for the selected batch first
      const studentsResponse = await teacherStudentsAPI.getMyStudents();
      const allStudents = studentsResponse?.data?.students || [];
      
      // Fix: Handle both string and number batch_id types
      const batchStudents = allStudents.filter((s: any) => {
        const studentBatchId = typeof s.batch_id === 'string' 
          ? parseInt(s.batch_id) 
          : s.batch_id;
        return studentBatchId === batchId;
      });
      
      if (batchStudents.length === 0) {
        setStudents([]);
        return;
      }
      
      // Try to fetch attendance records for the date
      try {
        const attendanceResponse = await teacherAttendanceAPI.getByBatchAndDate(
          batchId,
          selectedDate
        );
        
        const attendanceRecords = attendanceResponse?.success && Array.isArray(attendanceResponse.data?.attendance)
          ? attendanceResponse.data.attendance
          : [];
        
        // Map students with their attendance status
        const studentsWithAttendance = batchStudents.map((student: any) => {
          const attendance = attendanceRecords.find(
            (a: any) => {
              const attendanceStudentId = typeof a.student_id === 'string'
                ? parseInt(a.student_id)
                : a.student_id;
              return attendanceStudentId === student.id;
            }
          );
          return {
            id: student.id,
            name: student.name,
            present: attendance ? attendance.status === 'present' : true,
            attendanceId: attendance?.id,
            status: attendance?.status || 'present',
          };
        });
        
        setStudents(studentsWithAttendance);
      } catch (attendanceError: any) {
        // If attendance fetch fails, still show students with default present status
        setStudents(
          batchStudents.map((s: any) => ({
            id: s.id,
            name: s.name,
            present: true,
          }))
        );
      }
    } catch (error: any) {
      console.error('Failed to fetch attendance data:', error);
      toast.error('Failed to fetch attendance data');
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleAttendance = (studentId: number) => {
    setStudents(
      students.map((s) =>
        s.id === studentId ? { ...s, present: !s.present } : s
      )
    );
  };

  const handleSubmit = async () => {
    if (!selectedBatch || !selectedDate) {
      toast.error('Please select batch and date');
      return;
    }

    try {
      setSubmitting(true);
      const attendanceData = students.map((s) => ({
        studentId: s.id,
        status: s.present ? 'present' : 'absent',
      }));

      const response = await teacherAttendanceAPI.submit({
        batchId: parseInt(selectedBatch),
        date: selectedDate,
        attendance: attendanceData,
      });

      if (response?.success) {
        toast.success('Attendance submitted successfully');
        fetchAttendance(); // Refresh to get updated data
      } else {
        toast.error(response?.message || 'Failed to submit attendance');
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Failed to submit attendance'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateAttendance = async (studentId: number, newStatus: 'present' | 'absent') => {
    try {
      // Find the attendance record ID from the current data
      const attendanceRecord = students.find((s) => s.id === studentId);
      if (!attendanceRecord || !attendanceRecord.attendanceId) {
        // If no attendance record exists, submit new one
        const attendanceData = students.map((s) => ({
          studentId: s.id,
          status: s.id === studentId ? newStatus : (s.present ? 'present' : 'absent'),
        }));
        await teacherAttendanceAPI.submit({
          batchId: parseInt(selectedBatch),
          date: selectedDate,
          attendance: attendanceData,
        });
      } else {
        // Update existing record
        await teacherAttendanceAPI.update(attendanceRecord.attendanceId, newStatus);
      }
      toast.success('Attendance updated successfully');
      fetchAttendance(); // Refresh
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update attendance');
    }
  };

  const markAllPresent = () => {
    setStudents(students.map((s) => ({ ...s, present: true })));
  };

  const markAllAbsent = () => {
    setStudents(students.map((s) => ({ ...s, present: false })));
  };

  const markAllPresentAndSubmit = async () => {
    if (!selectedBatch || !selectedDate) {
      toast.error('Please select batch and date');
      return;
    }

    if (students.length === 0) {
      toast.error('No students found in this batch');
      return;
    }

    try {
      setSubmitting(true);
      // Mark all as present
      const attendanceData = students.map((s) => ({
        studentId: s.id,
        status: 'present' as const,
      }));

      const response = await teacherAttendanceAPI.submit({
        batchId: parseInt(selectedBatch),
        date: selectedDate,
        attendance: attendanceData,
      });

      if (response?.success) {
        toast.success('All students marked as present');
        fetchAttendance(); // Refresh to get updated data
      } else {
        toast.error(response?.message || 'Failed to submit attendance');
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Failed to submit attendance'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const presentCount = Array.isArray(students) ? students.filter((s) => s?.present).length : 0;

  // Pagination for previous days
  const paginatedStudents = useMemo(() => {
    if (isToday) return students;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return students.slice(startIndex, endIndex);
  }, [students, currentPage, itemsPerPage, isToday]);

  const totalPages = useMemo(() => {
    if (isToday) return 1;
    return Math.ceil(students.length / itemsPerPage);
  }, [students.length, itemsPerPage, isToday]);

  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Mark Attendance
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Mark attendance for your classes
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Select Batch *
              </label>
              <select
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
              >
                <option value="">Choose a batch</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
                Date *
              </label>
              <input
                type="date"
                value={selectedDate}
                max={today}
                onChange={(e) => {
                  const newDate = e.target.value;
                  if (newDate <= today) {
                    setSelectedDate(newDate);
                  }
                }}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-primary"
              />
            </div>
          </div>

          {selectedBatch && students.length > 0 && (
            <>
              {isToday ? (
                // Editable view for today
                <>
                  <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        Present: <span className="font-semibold text-slate-900 dark:text-white">{presentCount}</span> / {students.length}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={markAllPresent}
                        className="px-4 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        All Present
                      </button>
                      <button
                        onClick={markAllAbsent}
                        className="px-4 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        All Absent
                      </button>
                      <button
                        onClick={markAllPresentAndSubmit}
                        disabled={submitting}
                        className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? 'Submitting...' : 'Mark All Present & Submit'}
                      </button>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {students.map((student) => (
                        <div
                          key={student.id}
                          className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                                student.present
                                  ? 'bg-primary'
                                  : 'bg-slate-400 dark:bg-slate-600'
                              }`}
                            >
                              {student.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-slate-900 dark:text-white">
                              {student.name}
                            </span>
                          </div>
                          <button
                            onClick={() => toggleAttendance(student.id)}
                            className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                              student.present
                                ? 'bg-primary text-white hover:bg-primary/90'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-300 dark:hover:bg-slate-600'
                            }`}
                          >
                            {student.present ? 'Present' : 'Absent'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="px-8 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? 'Submitting...' : 'Submit Attendance'}
                    </button>
                  </div>
                </>
              ) : (
                // Read-only table view for previous days
                <>
                  <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Attendance for <span className="font-semibold text-slate-900 dark:text-white">{selectedDate}</span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                          Present: <span className="font-semibold">{presentCount}</span> / {students.length}
                        </p>
                      </div>
                      <div className="px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-lg text-xs font-medium">
                        Read Only
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <Table
                      columns={[
                        {
                          key: 'name',
                          label: 'Student Name',
                          render: (student: Student) => (
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                                  student.present
                                    ? 'bg-green-500'
                                    : 'bg-red-500'
                                }`}
                              >
                                {student.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-medium text-slate-900 dark:text-white">
                                {student.name}
                              </span>
                            </div>
                          ),
                        },
                        {
                          key: 'status',
                          label: 'Status',
                          render: (student: Student) => (
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                student.present
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                  : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                              }`}
                            >
                              {student.present ? 'Present' : 'Absent'}
                            </span>
                          ),
                        },
                      ]}
                      data={paginatedStudents}
                      keyExtractor={(student) => student.id.toString()}
                      loading={loading}
                      emptyMessage="No attendance records found for this date"
                    />
                    {totalPages > 1 && (
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalItems={students.length}
                        itemsPerPage={itemsPerPage}
                        onPageChange={setCurrentPage}
                      />
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {selectedBatch && !loading && students.length === 0 && (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="material-symbols-outlined text-6xl text-slate-300 dark:text-slate-700">
                groups
              </span>
              <p className="mt-4 text-slate-600 dark:text-slate-400">
                No students found in this batch
              </p>
            </div>
          )}

          {!selectedBatch && (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="material-symbols-outlined text-6xl text-slate-300 dark:text-slate-700">
                event_note
              </span>
              <p className="mt-4 text-slate-600 dark:text-slate-400">
                Select a batch and date to mark attendance
              </p>
            </div>
          )}

          {loading && (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <p className="text-slate-600 dark:text-slate-400">Loading...</p>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

