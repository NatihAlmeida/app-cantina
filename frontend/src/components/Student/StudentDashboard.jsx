import { useContext, useEffect, useMemo, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { AuthContext } from '../../context/AuthContext';
import { NotificationContext } from '../../context/NotificationContext';
import { ProductContext } from '../../context/ProductContext';
import Header from '../UI/Header';
import FilterBar from './FilterBar';
import ProductDetailsModal from './ProductDetailsModal';
import ReservationCart from './ReservationCart';
import SearchBar from './SearchBar';
import StudentProductCard from './StudentProductCard';

const PAGE_SIZE = 9;

export default function StudentDashboard() {
  const { products, createReservation } = useContext(ProductContext);
  const { user } = useContext(AuthContext);
  const { addLocalNotification } = useContext(NotificationContext);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDietary, setSelectedDietary] = useState('all');
  const [sortOrder, setSortOrder] = useState('default');
  const [page, setPage] = useState(1);
  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const filteredProducts = useMemo(() => {
    const list = products.filter((product) => {
      const matchesSearch =
        searchTerm === '' ||
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDietary =
        selectedDietary === 'all' || product.dietary?.includes(selectedDietary);

      return matchesSearch && matchesDietary && product.status === 'active';
    });

    if (sortOrder === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortOrder === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, searchTerm, selectedDietary, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const updateSearchTerm = (value) => {
    setSearchTerm(value);
    setPage(1);
  };

  const updateDietary = (value) => {
    setSelectedDietary(value);
    setPage(1);
  };

  const updateSortOrder = (value) => {
    setSortOrder(value);
    setPage(1);
  };

  const searchResults = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return [];
    return products
      .filter(
        (product) =>
          product.status === 'active' &&
          (product.name.toLowerCase().includes(term) || product.description.toLowerCase().includes(term))
      )
      .slice(0, 6);
  }, [products, searchTerm]);

  const handleAddToCart = (product, quantity = 1) => {
    if (user?.blocked) return;

    const stockQuantity = Number(product.quantity || 0);
    const requestedQuantity = Math.max(1, Number(quantity) || 1);
    if (stockQuantity <= 0) {
      setFeedback({ type: 'error', message: `Desculpe, ${product.name} está esgotado!` });
      return;
    }

    const alreadyInCart = cartItems.find((item) => item.id === product.id)?.quantity || 0;
    if (alreadyInCart + requestedQuantity > stockQuantity) {
      setFeedback({
        type: 'error',
        message: `Estoque insuficiente para ${product.name}. Você pode reservar até ${Math.max(0, stockQuantity - alreadyInCart)} unidade(s) a mais.`,
      });
      setCartOpen(true);
      return;
    }

    setCartItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + requestedQuantity }
            : item
        );
      }
      // Guarda o estoque separadamente: `quantity` passa a representar a quantidade no carrinho.
      return [...current, { ...product, stockQuantity, quantity: requestedQuantity }];
    });

    setCartOpen(true);
  };

  const incrementItem = (productId) => {
    setCartItems((current) => {
      const item = current.find((entry) => entry.id === productId);
      if (!item || item.quantity >= Number(item.stockQuantity ?? item.quantity)) {
        setFeedback({ type: 'error', message: `Quantidade máxima disponível atingida para ${item?.name || 'este produto'}.` });
        return current;
      }
      return current.map((entry) =>
        entry.id === productId ? { ...entry, quantity: entry.quantity + 1 } : entry
      );
    });
  };

  const decrementItem = (productId) => {
    setCartItems((current) =>
      current
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (productId) => {
    setCartItems((current) => current.filter((item) => item.id !== productId));
  };

  const handleCheckout = async ({ pickupDate, pickupTime }) => {
    if (cartItems.length === 0) return { success: true };

    const result = await createReservation({
      pickupDate,
      pickupTime,
      items: cartItems.map((item) => ({ productId: item.id, quantity: item.quantity })),
    });

    if (!result.success) return result;

    const confirmationMessage = `Reserva confirmada para ${pickupTime}. Você pode acompanhar em Minhas Reservas.`;
    setFeedback({ type: 'success', message: confirmationMessage });
    addLocalNotification(confirmationMessage);
    setCartItems([]);
    setCartOpen(false);
    return result;
  };

  return (
    <>
      <Header
        title="Cantina do Neném"
        searchSlot={
          <SearchBar
            searchTerm={searchTerm}
            setSearchTerm={updateSearchTerm}
            results={searchResults}
            onSelectResult={setSelectedProduct}
          />
        }
        cartCount={cartCount}
        onCartOpen={() => setCartOpen(true)}
      />

      <main className="container-custom py-6 pb-24">
        {user?.blocked && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            Sua conta foi temporariamente bloqueada. Procure a cantina.
          </div>
        )}

        {feedback && (
          <div
            className={`mb-5 rounded-2xl border p-4 text-sm font-semibold ${
              feedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <FilterBar
          selectedDietary={selectedDietary}
          setSelectedDietary={updateDietary}
          sortOrder={sortOrder}
          setSortOrder={updateSortOrder}
        />

        <section className="mt-5 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {paginatedProducts.map((product) => (
            <StudentProductCard
              key={product.id}
              product={product}
              onOpenDetails={setSelectedProduct}
            />
          ))}
        </section>

        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-500">Nenhum produto encontrado</p>
          </div>
        ) : (
          totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="grid h-10 w-10 place-items-center rounded-full border border-gray-200 bg-white text-gray-600 transition hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Página anterior"
              >
                <FaChevronLeft size={12} />
              </button>
              <span className="text-sm font-bold text-gray-600">
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page === totalPages}
                className="grid h-10 w-10 place-items-center rounded-full border border-gray-200 bg-white text-gray-600 transition hover:border-primary-300 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Próxima página"
              >
                <FaChevronRight size={12} />
              </button>
            </div>
          )
        )}
      </main>

      <ReservationCart
        items={cartItems}
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        onIncrement={incrementItem}
        onDecrement={decrementItem}
        onRemove={removeItem}
        onCheckout={handleCheckout}
      />

      {selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          isOpen
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}
    </>
  );
}
