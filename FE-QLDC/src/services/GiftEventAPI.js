import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

const giftEventApi = {
  // Lấy tất cả sự kiện
  getAllEvents: (filters) => {
    return axios.get(`${API_URL}/gift-events`, { params: filters });
  },

  // Lấy chi tiết sự kiện
  getEventById: (id) => {
    return axios.get(`${API_URL}/gift-events/${id}`);
  },

  // Tạo sự kiện mới
  createEvent: (data) => {
    return axios.post(`${API_URL}/gift-events`, data);
  },

  // Cập nhật sự kiện
  updateEvent: (id, data) => {
    return axios.patch(`${API_URL}/gift-events/${id}`, data);
  },

  // Đóng sự kiện
  closeEvent: (id) => {
    return axios.post(`${API_URL}/gift-events/${id}/close`);
  },

  // Xóa sự kiện
  deleteEvent: (id) => {
    return axios.delete(`${API_URL}/gift-events/${id}`);
  },

  // Lấy danh sách đăng ký
  getEventRegistrations: (eventId, filters) => {
    return axios.get(`${API_URL}/gift-events/${eventId}/registrations`, { params: filters });
  },

  // Đánh dấu đã nhận quà
  markAsReceived: (registrationId) => {
    return axios.post(`${API_URL}/gift-registrations/${registrationId}/mark-received`);
  },

  // Xuất danh sách
  exportRegistrations: (eventId) => {
    return axios.get(`${API_URL}/gift-events/${eventId}/export`);
  },

  // Công dân đăng ký nhận quà
  registerForEvent: (eventId) => {
    return axios.post(`${API_URL}/gift-events/${eventId}/register`);
  },

  // Lấy đăng ký của tôi
  getMyRegistrations: () => {
    return axios.get(`${API_URL}/gift-registrations/my`);
  },

  // Hủy đăng ký
  cancelRegistration: (registrationId) => {
    return axios.delete(`${API_URL}/gift-registrations/${registrationId}`);
  }
};

export default giftEventApi;