import { Calendar, Clock, IndianRupee, Stethoscope, Video, XCircle } from 'lucide-react';

const STATUS_COLOR_MAP = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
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

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeColor = STATUS_COLOR_MAP[status] || 'grey';
  const isVideo = visitType === 'video';
  const formattedDate = formatDateDDMMYYYY(date);

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <div>
          <span className="appointment-no">{appointmentNo}</span>
          <h3 className="appointment-doctor">
            <Stethoscope size={17} className="inline-icon" />
            <span>{doctorName}</span>
          </h3>
        </div>
        <div className="badge-group">
          {isVideo && (
            <span className="video-badge">
              <Video size={13} />
              <span>VIDEO</span>
            </span>
          )}
          <span className={`status-badge status-${badgeColor}`}>{status}</span>
        </div>
      </div>

      <div className="appointment-meta">
        <div className="meta-item">
          <Calendar size={15} />
          <span>{formattedDate}</span>
        </div>
        <div className="meta-item">
          <Clock size={15} />
          <span>{timeSlot}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Visit:</span>
          <span className="visit-label">{visitType}</span>
        </div>
        <div className="meta-item fee-item">
          <IndianRupee size={15} />
          <span>{fee}</span>
        </div>
      </div>

      {status === 'booked' && typeof onCancel === 'function' && (
        <div className="appointment-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={() => onCancel(appointmentNo)}
          >
            <XCircle size={15} />
            <span>Cancel</span>
          </button>
        </div>
      )}
    </article>
  );
}
