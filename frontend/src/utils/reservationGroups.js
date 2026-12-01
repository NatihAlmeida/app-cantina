export function groupReservationsByPickup(reservations) {
  const groups = new Map();

  reservations.forEach((reservation) => {
    const pickupTime = reservation.pickupTime || reservation.time || '';
    const key = `${reservation.pickupDate || ''}|${pickupTime}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        pickupDate: reservation.pickupDate,
        pickupTime,
        reservations: [],
      });
    }
    groups.get(key).reservations.push(reservation);
  });

  return [...groups.values()].sort((a, b) =>
    `${b.pickupDate || ''} ${b.pickupTime}`.localeCompare(`${a.pickupDate || ''} ${a.pickupTime}`)
  );
}

export function groupReservationsByStudentAndPickup(reservations) {
  const groups = new Map();

  reservations.forEach((reservation) => {
    const pickupTime = reservation.pickupTime || reservation.time || '';
    const studentKey = reservation.studentId ?? reservation.studentEmail ?? reservation.studentName ?? 'student';
    const key = `${studentKey}|${reservation.pickupDate || ''}|${pickupTime}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        studentId: reservation.studentId,
        studentName: reservation.studentName,
        studentEmail: reservation.studentEmail,
        studentProfilePicture: reservation.studentProfilePicture,
        pickupDate: reservation.pickupDate,
        pickupTime,
        reservations: [],
      });
    }
    groups.get(key).reservations.push(reservation);
  });

  return [...groups.values()].sort((a, b) =>
    `${a.studentName || ''} ${a.pickupDate || ''} ${a.pickupTime}`.localeCompare(
      `${b.studentName || ''} ${b.pickupDate || ''} ${b.pickupTime}`
    )
  );
}
