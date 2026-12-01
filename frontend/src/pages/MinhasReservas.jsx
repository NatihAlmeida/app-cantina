import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCalendarAlt, FaCheckCircle, FaClock, FaRegCalendarAlt } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import { ProductContext, RESERVATION_DEADLINE } from '../context/ProductContext';
import Header from '../components/UI/Header';
import { groupReservationsByPickup } from '../utils/reservationGroups';

const formatDate = (value) => {
  if (!value) return 'Data não informada';
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
};

const statusLabels = {
  confirmed: 'Confirmada',
  ready: 'Pronto para retirar',
  completed: 'Retirada',
  cancelled: 'Cancelada',
  not_picked_up: 'Não retirada',
  expired: 'Expirada',
  blocked: 'Bloqueada',
};

const statusClasses = {
  confirmed: 'bg-emerald-100 text-emerald-800',
  ready: 'bg-green-100 text-green-800',
  completed: 'bg-slate-100 text-slate-700',
  cancelled: 'bg-red-100 text-red-700',
  not_picked_up: 'bg-orange-100 text-orange-800',
  expired: 'bg-orange-100 text-orange-800',
  blocked: 'bg-red-100 text-red-800',
};

export default function MinhasReservas() {
  const { reservations, cancelReservation } = useContext(ProductContext);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(''), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const activeReservations = reservations.filter(
    (reservation) => !['cancelled', 'completed', 'not_picked_up'].includes(reservation.status)
  );
  const completedReservations = reservations.filter((reservation) =>
    ['completed', 'cancelled', 'not_picked_up'].includes(reservation.status)
  );
  const activeOrders = groupReservationsByPickup(activeReservations);
  const completedOrders = groupReservationsByPickup(completedReservations);

  const handleCancel = async (reservation) => {
    const result = await cancelReservation(reservation.id);
    setFeedback(result.success ? 'Reserva cancelada com sucesso.' : result.message);
  };

  return (
    <>
      <Header title="Minhas Reservas" />

      <main className="container-custom py-6 pb-24">
        {user?.blocked && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            Sua conta foi temporariamente bloqueada. Procure a cantina.
          </div>
        )}

        {feedback && (
          <div className="mb-5 rounded-2xl border border-primary-200 bg-primary-50 p-4 text-sm font-semibold text-primary-800">
            {feedback}
          </div>
        )}

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-primary-700">Acompanhe sua retirada</h2>
            <p className="text-gray-500">Gerencie suas reservas ativas e histórico</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="btn-secondary w-fit"
          >
            <FaArrowLeft />
            Voltar ao cardápio
          </button>
        </div>

        <section className="mb-8">
          <h3 className="mb-3 flex items-center text-lg font-semibold text-gray-700">
            <FaRegCalendarAlt className="mr-2 text-primary-500" />
            Reservas Ativas
          </h3>

          {activeReservations.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
              <p className="text-gray-500">Nenhuma reserva ativa no momento</p>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="mt-3 font-semibold text-primary-600 hover:text-primary-700"
              >
                Fazer nova reserva →
              </button>
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {activeOrders.map((order) => (
                <ReservationOrder
                  key={order.key}
                  order={order}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </section>

        {completedReservations.length > 0 && (
          <section>
            <h3 className="mb-3 text-lg font-semibold text-gray-700">Histórico</h3>
            <div className="space-y-3">
              {completedOrders.map((order) => (
                <section key={order.key} className="rounded-2xl bg-white p-4 shadow-sm">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                    <div>
                      <p className="font-bold text-gray-900">Pedido de reserva</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(order.pickupDate)} às {order.pickupTime || 'horário não informado'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-gray-500">
                      {order.reservations.length} {order.reservations.length === 1 ? 'item' : 'itens'}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {order.reservations.map((reservation) => (
                      <OrderItem key={reservation.id} reservation={reservation} />
                    ))}
                  </div>
                  <OrderTotal reservations={order.reservations} />
                </section>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}

function ReservationOrder({ order, onCancel }) {
  return (
    <article className="rounded-2xl border-l-4 border-primary-600 bg-white p-4 shadow-md">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <h4 className="font-extrabold text-gray-900">Pedido de reserva</h4>
          <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
            <FaCalendarAlt size={12} /> {formatDate(order.pickupDate)}
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
            <FaClock size={12} /> {order.pickupTime || 'Horário não informado'}
          </p>
        </div>
        <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-700">
          {order.reservations.length} {order.reservations.length === 1 ? 'item' : 'itens'}
        </span>
      </div>
      <div className="space-y-4">
        {order.reservations.map((reservation) => (
          <div key={reservation.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
            <OrderItem reservation={reservation} onCancel={() => onCancel(reservation)} />
          </div>
        ))}
      </div>
      <OrderTotal reservations={order.reservations} />
    </article>
  );
}

function OrderItem({ reservation, onCancel }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className="font-bold text-gray-900">{reservation.productName}</p>
        <p className="mt-1 text-sm text-gray-600">
          {reservation.quantity} {reservation.quantity === 1 ? 'unidade' : 'unidades'}
          {' · '}{formatCurrency(reservation.price)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClasses[reservation.status] || 'bg-gray-100 text-gray-800'}`}>
          {statusLabels[reservation.status] || 'Confirmada'}
        </span>
        {onCancel && reservation.status === 'confirmed' && (
          <button
            type="button"
            onClick={onCancel}
            disabled={!reservation.cancellable}
            className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
          >
            Cancelar item
          </button>
        )}
        {onCancel && reservation.status === 'confirmed' && !reservation.cancellable && (
          <span className="text-xs text-orange-700">Cancelamento até {RESERVATION_DEADLINE}</span>
        )}
      </div>
    </div>
  );
}

function OrderTotal({ reservations }) {
  const total = reservations.reduce((sum, reservation) => sum + Number(reservation.price || 0), 0);
  return (
    <div className="mt-4 flex items-center justify-between border-t pt-3">
      <span className="text-sm font-semibold text-gray-600">Total do pedido</span>
      <span className="text-lg font-extrabold text-gray-900">{formatCurrency(total)}</span>
    </div>
  );
}

function formatCurrency(value) {
  return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
}
