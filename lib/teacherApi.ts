import api from './api';

// Teacher-specific APIs - use same endpoints as admin but backend filters by teacher
export const teacherBatchesAPI = {
  getMyBatches: async () => {
    const response = await api.get('/batches');
    return response.data;
  },
};

export const teacherStudentsAPI = {
  getMyStudents: async (page: number = 1, limit: number = 10, batchId?: number) => {
    let url = `/students?page=${page}&limit=${limit}`;
    if (batchId) {
      url += `&batchId=${batchId}`;
    }
    const response = await api.get(url);
    return response.data;
  },
};


export const teacherHomeworkAPI = {
  getMyHomework: async (type?: 'homework' | 'notice', page: number = 1, limit: number = 10) => {
    let url = `/homework/my?page=${page}&limit=${limit}`;
    if (type) {
      url += `&type=${type}`;
    }
    const response = await api.get(url);
    return response.data;
  },
  create: async (data: any) => {
    const response = await api.post('/homework', data);
    return response.data;
  },
  createNotice: async (data: any) => {
    const response = await api.post('/homework/notice', data);
    return response.data;
  },
  update: async (id: number, data: any) => {
    if (!id || isNaN(id)) {
      throw new Error('Invalid homework ID');
    }
    const response = await api.put(`/homework/${id}`, data);
    return response.data;
  },
  getByBatch: async (batchId: number) => {
    const response = await api.get(`/homework/batch/${batchId}`);
    return response.data;
  },
};

export const teacherAttendanceAPI = {
  getByBatchAndDate: async (batchId: number, date: string) => {
    const response = await api.get(
      `/attendance?batchId=${batchId}&date=${date}`
    );
    return response.data;
  },
  getHistory: async (batchId: number, page: number = 1, limit: number = 10, startDate?: string, endDate?: string) => {
    let url = `/attendance/batch/${batchId}/history?page=${page}&limit=${limit}`;
    if (startDate && endDate) {
      url += `&startDate=${startDate}&endDate=${endDate}`;
    }
    const response = await api.get(url);
    return response.data;
  },
  submit: async (data: any) => {
    const response = await api.post('/attendance/mark', data);
    return response.data;
  },
  update: async (id: number, status: 'present' | 'absent') => {
    const response = await api.put(`/attendance/${id}`, { status });
    return response.data;
  },
};

