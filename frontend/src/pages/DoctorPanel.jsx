import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Power,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const NEXT_LABEL_MAP = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
};

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;
    let active = true;

    async function loadDoctorDashboard() {
      setLoading(true);
      setError('');
      try {
        const [doctorsRes, appointmentsRes] = await Promise.all([
          api.getDoctors(),
          api.getAllAppointments(token),
        ]);
        if (!active) return;
        setDoctors(doctorsRes.doctors || []);
        setAppointments(appointmentsRes.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.message || 'Unable to load doctor dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDoctorDashboard();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleToggleAvailability = async (doctor) => {
    setError('');
    setFeedback('');
    try {
      const nextAvailability = !doctor.isAvailable;
      const res = await api.toggleDoctorAvailability(doctor._id, nextAvailability, token);
      const updatedDoc = res.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === updatedDoc._id ? updatedDoc : d)));
      setFeedback(
        `${updatedDoc.name} is now ${
          updatedDoc.isAvailable ? 'available' : 'unavailable'
        } (cache invalidated).`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to update doctor availability.');
    }
  };

  const handleProgressStatus = async (appointment) => {
    const nextStatus = NEXT_STATUS_MAP[appointment.status];
    if (!nextStatus) return;

    setError('');
    setFeedback('');
    try {
      const res = await api.updateAppointmentStatus(appointment._id, nextStatus, token);
      const updated = res.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setFeedback(`Appointment ${updated.appointmentNo} progressed to "${updated.status}".`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to update appointment status.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor Consultation Panel</h1>
          <p>Manage clinic availability and progress patient appointments through consultation.</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="panel">
          <LoadingSpinner label="Loading doctor tools…" />
        </div>
      ) : (
        <div className="doctor-panel-stack">
          <section className="panel">
            <h2 className="panel-title">
              <Stethoscope size={19} />
              <span>Doctor Availability Controls</span>
            </h2>
            <div className="doctor-availability-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="availability-row">
                  <div>
                    <strong>{doc.name}</strong>
                    <span className="availability-spec">
                      {doc.specialization} • ₹{doc.consultationFee}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`btn-toggle ${doc.isAvailable ? 'on' : 'off'}`}
                    onClick={() => handleToggleAvailability(doc)}
                  >
                    <Power size={15} />
                    <span>{doc.isAvailable ? 'Available (Click to Pause)' : 'Unavailable (Click to Enable)'}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">
              <UserCheck size={19} />
              <span>Appointment Status Queue ({appointments.length})</span>
            </h2>

            {appointments.length === 0 ? (
              <p className="empty-hint">No clinic appointments scheduled yet.</p>
            ) : (
              <div className="queue-table-wrapper">
                <table className="queue-table">
                  <thead>
                    <tr>
                      <th>Appointment No</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date & Slot</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const nextStatus = NEXT_STATUS_MAP[appt.status];
                      const nextLabel = NEXT_LABEL_MAP[appt.status];
                      return (
                        <tr key={appt._id}>
                          <td>
                            <code>{appt.appointmentNo}</code>
                          </td>
                          <td>{appt.patientId?.name || 'Patient'}</td>
                          <td>{appt.doctorId?.name || 'Doctor'}</td>
                          <td>
                            <span className="table-date">
                              <Calendar size={14} /> {formatDateDDMMYYYY(appt.date)}
                            </span>{' '}
                            <span className="table-slot">
                              <Clock size={14} /> {appt.timeSlot}
                            </span>
                          </td>
                          <td className="capitalize">{appt.visitType}</td>
                          <td>
                            <span className={`status-badge status-${
                              appt.status === 'booked'
                                ? 'blue'
                                : appt.status === 'checked-in'
                                  ? 'teal'
                                  : appt.status === 'in-consultation'
                                    ? 'orange'
                                    : appt.status === 'completed'
                                      ? 'green'
                                      : 'grey'
                            }`}>
                              {appt.status}
                            </span>
                          </td>
                          <td>
                            {nextStatus ? (
                              <button
                                type="button"
                                className="btn-step"
                                onClick={() => handleProgressStatus(appt)}
                              >
                                <span>{nextLabel}</span>
                                <ArrowRight size={14} />
                              </button>
                            ) : (
                              <span className="muted-action">No actions</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
