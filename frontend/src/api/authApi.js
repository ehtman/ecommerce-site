/**
 * src/api/authApi.js – one small function per auth endpoint of the backend.
 *
 * WHAT: A thin "API client": each function maps to exactly ONE route of the server
 *       (shopease-learning/server/src/modules/auth/auth.routes.js and users/user.routes.js).
 * WHY:  Pages and Redux thunks call `authApi.login(values)` and never need to know URLs
 *       or HTTP methods. If the server renames a route, we change ONE line here.
 * RETURNS: thanks to the response interceptor, every function resolves to the envelope
 *          { success, message, data } or rejects with { status, message, errors }.
 * USED BY: store/slices/authSlice.js (login-style calls), EmailPages, UnverifiedBanner,
 *          pages/customer/ProfilePage.jsx (userApi: edit profile, change password).
 */
import api from './axios';

export const authApi = {
  // POST /api/auth/register  { name, email, password } → { token, user }
  register: (body) => api.post('/auth/register', body),
  // POST /api/auth/login  { email, password } → { token, user }
  login: (body) => api.post('/auth/login', body),
  // POST /api/auth/admin/login – same body, but only admins pass (403 for customers)
  adminLogin: (body) => api.post('/auth/admin/login', body),
  // POST /api/auth/google  { credential } – the ID token the Google button gives us
  googleLogin: (credential) => api.post('/auth/google', { credential }),
  // POST /api/auth/logout – the server only answers 200 (JWTs are stateless)
  logout: () => api.post('/auth/logout'),
  // GET /api/auth/me – "who am I?" for the token we send
  me: () => api.get('/auth/me'),
  // POST /api/auth/verify-email  { token } – the token from the emailed link
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  // POST /api/auth/resend-verification – logged in, rate limited
  resendVerification: () => api.post('/auth/resend-verification'),
  // POST /api/auth/forgot-password  { email } – same answer whether the email exists or not
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  // POST /api/auth/password-setup – generic response; emails passwordless guest accounts
  requestPasswordSetup: (email) => api.post('/auth/password-setup', { email }),
  // POST /api/auth/reset-password  { token, password }
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
};

export const userApi = {
  // PUT /api/users/profile  { name, phone } → the updated user.
  // A PARTIAL update: the server only looks at `name` and `phone` (email/role are ignored),
  // and phone "" means "remove my phone number".
  updateProfile: (body) => api.put('/users/profile', body),
  // PUT /api/users/password  { currentPassword, newPassword } → { token } (a fresh JWT).
  // The server makes every OLD token invalid when the password changes, so the page must
  // store this new token or the very next request would log the user out.
  changePassword: (body) => api.put('/users/password', body),
  // PUT /api/users/initial-password { password } for auto-created guest accounts.
  setInitialPassword: (password) => api.put('/users/initial-password', { password }),
};
