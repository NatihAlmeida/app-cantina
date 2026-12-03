import ProductImage from "../ProductImage";
import { useMemo, useState } from 'react';
import { FaCalendarAlt, FaClock, FaRegTrashAlt, FaShoppingBag, FaTimes } from 'react-icons/fa';
import {
  getCanteenDate,
  isBeforeReservationDeadline,
  PICKUP_TIMES,
  RESERVATION_DEADLINE,
} from '../../context/ProductContext';
import RequiredLabel from '../UI/RequiredLabel';

const formatCurrency = (value) => `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
const getTodayInputValue = () => getCanteenDate();

export default function ReservationCart({
  items,
  isOpen,
  onClose,
  onIncrement,
  onDecrement,
  onRemove,
  onCheckout,
}) {
  const [pickupDate, setPickupDate] = useState(getTodayInputValue);
  const [pickupTime, setPickupTime] = useState(PICKUP_TIMES[0]);
  const [checkoutError, setCheckoutError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const formattedDate = useMemo(() => {
    if (!pickupDate) return '';
    const [year, month, day] = pickupDate.split('-');
    return `${day}/${month}/${year}`;
  }, [pickupDate]);

  if (!isOpen) return null;

  const handleCheckout = async () => {
    if (!pickupDate || !pickupTime) {
      setCheckoutError('Escolha a data e o horário de retirada.');
      return;
    }

    if (!PICKUP_TIMES.includes(pickupTime)) {
      setCheckoutError('Escolha um dos horários disponíveis entre 18:00 e 21:00.');
      return;
    }

    if (!isBeforeReservationDeadline(pickupDate)) {
      setCheckoutError(`As reservas para hoje se encerraram às ${RESERVATION_DEADLINE}.`);
      return;
    }

    setCheckoutError('');
    setSubmitting(true);
    try {
      const result = await onCheckout({ pickupDate, pickupTime });
      if (result && !result.success) {
        setCheckoutError(result.message || 'Não foi possível finalizar a reserva. Tente novamente.');
      }
    } catch (error) {
      setCheckoutError(error?.message || 'Não foi possível finalizar a reserva. Verifique sua conexão e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Fechar carrinho"
        className="fixed inset-0 z-50 cursor-default bg-black/45"
        onClick={onClose}
      />
      <aside className="fixed right-0 top-0 z-50 flex h-[100dvh] max-h-[100dvh] w-full max-w-[440px] flex-col bg-white shadow-2xl">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-primary-100 px-4 sm:h-20 sm:px-5">
          <h2 className="flex items-center gap-3 text-base font-extrabold uppercase text-gray-900">
            <FaShoppingBag size={15} className="text-primary-700" />
            Carrinho
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full text-gray-900 transition hover:bg-primary-50"
            aria-label="Fechar carrinho"
          >
            <FaTimes size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-5">
          {items.length === 0 ? (
            <div className="grid h-full place-items-center py-12 text-center">
              <div>
                <p className="font-semibold text-gray-800">Seu carrinho está vazio</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-3 text-sm font-semibold text-primary-700 underline"
                >
                  Continuar comprando
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {items.map((item) => (
                <article key={item.id} className="flex items-start gap-3 py-4 sm:gap-4">
                  {item.image ? (
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      className="h-20 w-20 shrink-0 rounded-xl bg-primary-50 p-1 object-contain"
                    />
                  ) : (
                    <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-primary-50 text-[10px] font-bold text-gray-400">
                      Sem foto
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-sm font-extrabold text-gray-900">{item.name}</h3>
                    <p className="mt-1 text-xs text-gray-500">
                      Unitário: {formatCurrency(item.price)}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-primary-700">
                      Subtotal: {formatCurrency(item.price * item.quantity)}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <div className="inline-flex h-9 items-center rounded-lg border border-gray-100 bg-gray-50">
                        <button
                          type="button"
                          onClick={() => onDecrement(item.id)}
                          className="grid h-9 w-9 place-items-center text-lg font-bold text-gray-900 transition hover:bg-primary-50"
                          aria-label={`Diminuir quantidade de ${item.name}`}
                        >
                          -
                        </button>
                        <span className="grid h-9 w-8 place-items-center text-sm font-bold text-gray-700">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          disabled={item.quantity >= Number(item.stockQuantity ?? item.quantity)}
                          className="grid h-9 w-9 place-items-center text-sm font-bold text-gray-900 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Aumentar quantidade de ${item.name}`}
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remover ${item.name}`}
                      >
                        <FaRegTrashAlt size={13} />
                        Remover
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="max-h-[58dvh] shrink-0 overflow-y-auto border-t border-primary-100 bg-white px-4 py-4 sm:px-5 sm:py-5">
          {items.length > 0 && (
            <div className="mb-4 rounded-2xl border border-primary-100 bg-primary-50/70 p-4">
              <h3 className="text-sm font-extrabold text-gray-900">Retirada da reserva</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block min-w-0">
                  <span className="mb-1 flex items-center gap-2 text-xs font-bold text-gray-600">
                    <FaCalendarAlt className="text-primary-700" />
                    <RequiredLabel>Data</RequiredLabel>
                  </span>
                  <input
                    type="date"
                    min={getTodayInputValue()}
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    required
                    className="h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-2 text-sm font-semibold text-gray-800 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                  />
                </label>

                <label className="block min-w-0">
                  <span className="mb-1 flex items-center gap-2 text-xs font-bold text-gray-600">
                    <FaClock className="text-primary-700" />
                    <RequiredLabel>Horário</RequiredLabel>
                  </span>
                  <select
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    required
                    className="h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-2 text-sm font-semibold text-gray-800 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                  >
                    {PICKUP_TIMES.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="mt-3 text-xs font-semibold text-primary-800">
                Retirada em {formattedDate} às {pickupTime}
              </p>
              {checkoutError && (
                <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs font-semibold text-red-700">
                  {checkoutError}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-between text-sm text-gray-600">
            <span>Subtotal</span>
            <span>{formatCurrency(total)}</span>
          </div>
          <div className="mt-2 flex justify-between text-lg font-extrabold uppercase text-gray-900">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            disabled={items.length === 0 || submitting}
            className="mt-4 h-12 w-full rounded-xl bg-primary-700 text-sm font-extrabold uppercase text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {submitting ? 'Confirmando...' : 'Finalizar reserva'}
          </button>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full text-center text-sm font-semibold text-gray-600 underline transition hover:text-primary-700"
            >
              Continuar comprando
            </button>
          )}

          {itemCount > 0 && (
            <p className="mt-2 text-center text-xs text-gray-400">
              {itemCount} {itemCount === 1 ? 'item selecionado' : 'itens selecionados'}
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
