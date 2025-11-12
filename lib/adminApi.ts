import api from './api';

// Students API
export const studentsAPI = {
  getAll: async (page: number = 1, limit: number = 10, batchId?: number) => {
    let url = `/students?page=${page}&limit=${limit}`;
    if (batchId) {
      url += `&batchId=${batchId}`;
    }
    const response = await api.get(url);
    return response.data;
  },
  getById: async (id: number) => {
    const response = await api.get(`/students/${id}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/admin/create-student', data);
    return response.data;
  },
  update: async (id: number, data: any) => {
    const response = await api.put(`/students/${id}`, data);
    return response.data;
  },
  delete: async (id: number) => {
    const response = await api.delete(`/students/${id}`);
    return response.data;
  },
};

// Batches API
export const batchesAPI = {
  getAll: async (page: number = 1, limit: number = 10) => {
    const response = await api.get(`/batches?page=${page}&limit=${limit}`);
    return response.data;
  },
  getById: async (id: number) => {
    const response = await api.get(`/batches/${id}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/batches', data);
    return response.data;
  },
  update: async (id: number, data: any) => {
    const response = await api.put(`/batches/${id}`, data);
    return response.data;
  },
  delete: async (id: number) => {
    const response = await api.delete(`/batches/${id}`);
    return response.data;
  },
};

// Fees API
export const feesAPI = {
  getAll: async (page: number = 1, limit: number = 10) => {
    const response = await api.get(`/fees?page=${page}&limit=${limit}`);
    return response.data;
  },
  getPending: async () => {
    const response = await api.get('/fees/pending');
    return response.data;
  },
  markPaid: async (id: number, data: any) => {
    const response = await api.put(`/fees/${id}/mark-paid`, data);
    return response.data;
  },
  sendReminder: async (id: number) => {
    const response = await api.post(`/fees/${id}/send-reminder`);
    return response.data;
  },
};

// Fee Structure API
export const feeStructureAPI = {
  getAll: async () => {
    const response = await api.get('/admin/fee-structure');
    return response.data;
  },
  getByStandard: async (standard: number) => {
    const response = await api.get(`/admin/fee-structure/standard/${standard}`);
    return response.data;
  },
  getById: async (id: number) => {
    const response = await api.get(`/admin/fee-structure/${id}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/admin/fee-structure', data);
    return response.data;
  },
  update: async (id: number, data: any) => {
    const response = await api.put(`/admin/fee-structure/${id}`, data);
    return response.data;
  },
  delete: async (id: number) => {
    const response = await api.delete(`/admin/fee-structure/${id}`);
    return response.data;
  },
};

// Attendance API
export const attendanceAPI = {
  getByBatchAndDate: async (batchId: number, date: string) => {
    const response = await api.get(
      `/attendance?batchId=${batchId}&date=${date}`
    );
    return response.data;
  },
  submit: async (data: any) => {
    const response = await api.post('/attendance/mark', data);
    return response.data;
  },
};

// Homework API
export const homeworkAPI = {
  getAll: async (page: number = 1, limit: number = 10) => {
    const response = await api.get(`/homework?page=${page}&limit=${limit}`);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/homework', data);
    return response.data;
  },
  getByBatch: async (batchId: number) => {
    const response = await api.get(`/homework/batch/${batchId}`);
    return response.data;
  },
};

// Teacher API
export const teachersAPI = {
  create: async (data: any) => {
    const response = await api.post('/admin/create-teacher', data);
    return response.data;
  },
  getAll: async (page: number = 1, limit: number = 10) => {
    const response = await api.get(`/admin/teachers?page=${page}&limit=${limit}`);
    return response.data;
  },
};

// Standards and Subjects API
export const standardsAPI = {
  getAll: async () => {
    const response = await api.get('/standards');
    return response.data;
  },
  getSubjects: async (standard: string) => {
    const response = await api.get(`/standards/subjects/${encodeURIComponent(standard)}`);
    return response.data;
  },
};

// Notifications API
export const notificationsAPI = {
  getAll: async (page: number = 1, limit: number = 10, type?: string, status?: string) => {
    let url = `/notifications?page=${page}&limit=${limit}`;
    if (type) {
      url += `&type=${type}`;
    }
    if (status) {
      url += `&status=${status}`;
    }
    const response = await api.get(url);
    return response.data;
  },
  getById: async (id: number) => {
    const response = await api.get(`/notifications/${id}`);
    return response.data;
  },
  getByStudent: async (studentId: number, page: number = 1, limit: number = 10) => {
    const response = await api.get(
      `/notifications/student/${studentId}?page=${page}&limit=${limit}`
    );
    return response.data;
  },
  getByBatch: async (batchId: number, page: number = 1, limit: number = 10) => {
    const response = await api.get(
      `/notifications/batch/${batchId}?page=${page}&limit=${limit}`
    );
    return response.data;
  },
};

