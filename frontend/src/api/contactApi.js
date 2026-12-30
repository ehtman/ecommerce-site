import api from './axios';

export const contactApi = {
  send: (body) => api.post('/contact', body),
};
