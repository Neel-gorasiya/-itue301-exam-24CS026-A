const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${response.status}`,
      response.status,
      data
    );
  }

  return data;
}

export const api = {
  register: (payload) => request('/api/v1/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/v1/auth/login', { method: 'POST', body: payload }),
  getDoctors: () => request('/api/v1/doctors'),
  toggleDoctorAvailability: (doctorId, isAvailable, token) =>
    request(`/api/v1/doctors/${doctorId}`, {
      method: 'PATCH',
      body: { isAvailable },
      token,
    }),
  createAppointment: (payload, token) =>
    request('/api/v1/appointments', {
      method: 'POST',
      body: payload,
      token,
    }),
  getMyAppointments: (token) =>
    request('/api/v1/appointments/my', { token }),
  getAllAppointments: (token) =>
    request('/api/v1/appointments', { token }),
  cancelAppointment: (appointmentId, token) =>
    request(`/api/v1/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
      token,
    }),
  updateAppointmentStatus: (appointmentId, status, token) =>
    request(`/api/v1/appointments/${appointmentId}/status`, {
      method: 'PATCH',
      body: { status },
      token,
    }),
};

export { API_BASE_URL, ApiError };
