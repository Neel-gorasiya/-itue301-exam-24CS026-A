import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  Stethoscope,
  Video,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedInfo, setBookedInfo] = useState(null);

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadDoctors() {
      setLoadingDoctors(true);
      try {
        const data = await api.getDoctors();
        if (!active) return;
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((doc) => doc.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load doctors.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }
    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Fee is strictly derived during rendering, never stored in separate state
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedInfo(null);

    if (!doctorId) {
      setError('Please select an available doctor.');
      return;
    }

    if (!date) {
      setError('Please select an appointment date.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.createAppointment(
        { doctorId, date, timeSlot, visitType },
        token
      );
      setBookedInfo({
        appointmentNo: response.appointmentNo || response.appointment?.appointmentNo,
        doctorName: selectedDoctor?.name,
        fee: response.appointment?.fee ?? payableFee,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Could not complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Book Clinic Appointment</h1>
          <p>Select a specialist, choose your preferred date and slot, and confirm visit type.</p>
        </div>
        <Link to="/my-appointments" className="btn-secondary">
          View My Appointments
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {bookedInfo && (
        <div className="alert alert-success booking-success" role="status">
          <CheckCircle2 size={20} />
          <div>
            <strong>Appointment Confirmed!</strong> Reference ID:{' '}
            <code className="appointment-code">{bookedInfo.appointmentNo}</code> with{' '}
            {bookedInfo.doctorName} (Fee: ₹{bookedInfo.fee}).{' '}
            <Link to="/my-appointments" className="text-link">
              Go to My Appointments
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="booking-grid">
        <div className="booking-main">
          <section className="panel">
            <h2 className="panel-title">
              <Stethoscope size={19} />
              <span>1. Select a Doctor</span>
            </h2>

            {loadingDoctors ? (
              <LoadingSpinner label="Loading clinic specialists..." />
            ) : doctors.length === 0 ? (
              <p className="empty-hint">No doctors found. Run the seed script to populate doctors.</p>
            ) : (
              <div className="doctor-grid">
                {doctors.map((doc) => {
                  const isSelected = doc._id === doctorId;
                  return (
                    <button
                      type="button"
                      key={doc._id}
                      disabled={!doc.isAvailable}
                      onClick={() => setDoctorId(doc._id)}
                      className={`doctor-card ${isSelected ? 'selected' : ''} ${
                        !doc.isAvailable ? 'unavailable' : ''
                      }`}
                    >
                      <div className="doctor-card-head">
                        <h3>{doc.name}</h3>
                        <span
                          className={`availability-pill ${
                            doc.isAvailable ? 'available' : 'offline'
                          }`}
                        >
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      <p className="doctor-spec">{doc.specialization}</p>
                      <div className="doctor-fee">
                        <IndianRupee size={15} />
                        <span>{doc.consultationFee} in-person</span>
                        <span className="fee-discount">
                          • ₹{Math.round(doc.consultationFee * 0.8)} video
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="panel">
            <h2 className="panel-title">
              <Calendar size={19} />
              <span>2. Date, Slot & Consultation Type</span>
            </h2>

            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="appointment-date">Appointment Date</label>
                <input
                  id="appointment-date"
                  type="date"
                  min={getTodayDateString()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Visit Type</label>
                <div className="visit-toggle">
                  <button
                    type="button"
                    className={`toggle-option ${visitType === 'in-person' ? 'active' : ''}`}
                    onClick={() => setVisitType('in-person')}
                  >
                    <MapPin size={16} />
                    <span>In-Person (100%)</span>
                  </button>
                  <button
                    type="button"
                    className={`toggle-option ${visitType === 'video' ? 'active' : ''}`}
                    onClick={() => setVisitType('video')}
                  >
                    <Video size={16} />
                    <span>Video (20% Off)</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>
                <Clock size={15} className="inline-icon" /> Select Time Slot
              </label>
              <div className="slot-grid">
                {ALLOWED_SLOTS.map((slot) => (
                  <button
                    type="button"
                    key={slot}
                    className={`slot-pill ${timeSlot === slot ? 'active' : ''}`}
                    onClick={() => setTimeSlot(slot)}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="booking-summary panel">
          <h2>Booking Summary</h2>
          <div className="summary-rows">
            <div className="summary-row">
              <span>Doctor</span>
              <strong>{selectedDoctor ? selectedDoctor.name : 'Not selected'}</strong>
            </div>
            <div className="summary-row">
              <span>Specialization</span>
              <strong>{selectedDoctor ? selectedDoctor.specialization : '—'}</strong>
            </div>
            <div className="summary-row">
              <span>Date</span>
              <strong>{date || '—'}</strong>
            </div>
            <div className="summary-row">
              <span>Time Slot</span>
              <strong>{timeSlot}</strong>
            </div>
            <div className="summary-row">
              <span>Visit Type</span>
              <strong className="capitalize">{visitType}</strong>
            </div>
          </div>

          <div className="payable-box">
            <span>Payable Fee</span>
            <strong className="payable-amount">₹{payableFee}</strong>
            {visitType === 'video' && selectedDoctor && (
              <small>Includes 20% video consultation discount</small>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary btn-full"
            disabled={submitting || !selectedDoctor || !selectedDoctor.isAvailable}
          >
            {submitting ? 'Confirming Booking...' : 'Confirm Appointment'}
          </button>
        </aside>
      </form>
    </div>
  );
}
