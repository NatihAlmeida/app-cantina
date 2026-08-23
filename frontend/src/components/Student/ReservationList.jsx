import { useContext, useEffect, useState } from 'react';
import { FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import { ProductContext } from '../../context/ProductContext';

export default function ReservationList() {
  const { reservations, cancelReservation } = useContext(ProductContext);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(''), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // O backend ja devolve so as reservas do aluno logado (GET /reservations/me).
  const userReservations = reservations;

  const handleCancel = async (reservation) => {
    const result = await cancelReservation(reservation.id);
    if (!result.success) setFeedback(result.message);
  };

  if (userReservations.length === 0) {
    return (
      <div className="rounded-xl bg-gray-50 p-8 text-center">
        <FaCheckCircle className="mx-auto mb-3 text-4xl text-gray-300" />
        <p className="text-gray-600">Você não tem reservas no momento.</p>
        <p className="text-sm text-gray-500">Faça uma reserva no cardápio para vê-la aqui.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          {feedback}
        </div>
      )}
      {userReservations.map((reservation) => (
        <article
          key={reservation.id}
          className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-3">
              {reservation.image && (
                <img
                  src={reservation.image}
                  alt={reservation.productName}
                  className="h-16 w-16 rounded-lg object-cover"
                />
              )}
              <div>
                <p className="font-extrabold text-gray-900">{reservation.productName}</p>
                <p className="text-sm text-gray-600">
                  {reservation.quantity} unidade{reservation.quantity > 1 ? 's' : ''} •{' '}
                  R$ {reservation.price.toFixed(2).replace('.', ',')}
                </p>
                <p className="text-xs text-gray-500">
                  Retirada: {reservation.pickupDate} às {reservation.time}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusClass(
                  reservation.status
                )}`}
              >
                {getStatusLabel(reservation.status)}
              </span>

              {reservation.status === 'confirmed' && (
                <button
                  type="button"
                  onClick={() => handleCancel(reservation)}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                >
                  <FaTimesCircle />
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function getStatusLabel(status) {
  const labels = {
    confirmed: 'Confirmada',
    cancelled: 'Cancelada',
    completed: 'Retirada',
    not_picked_up: 'Não retirada',
    expired: 'Expirada',
  };
  return labels[status] || status;
}

function getStatusClass(status) {
  const classes = {
    confirmed: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-red-100 text-red-700',
    completed: 'bg-slate-100 text-slate-700',
    not_picked_up: 'bg-orange-100 text-orange-800',
    expired: 'bg-orange-100 text-orange-800',
  };
  return classes[status] || 'bg-gray-100 text-gray-800';
}
