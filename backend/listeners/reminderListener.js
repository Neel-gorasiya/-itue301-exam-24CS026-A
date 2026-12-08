const appointmentEvents = require('../events/appointmentEvents');

let listenerRegistered = false;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function registerReminderListener() {
  if (listenerRegistered) {
    return;
  }

  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      const formattedDate =
        date instanceof Date ? date.toISOString().slice(0, 10) : String(date || '');

      console.log(
        `[REMINDER] start | ${new Date().toISOString()} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${formattedDate} | timeSlot=${timeSlot}`
      );

      await delay(2000);

      console.log(
        `[REMINDER] done | ${new Date().toISOString()} | appointmentNo=${appointmentNo} | SMS reminder sent`
      );
    } catch (err) {
      console.error('[REMINDER] error processing reminder:', err);
    }
  });

  listenerRegistered = true;
}

module.exports = registerReminderListener;
