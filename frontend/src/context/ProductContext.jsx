/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import { ApiError } from '../api/httpClient';
import {
  listActiveProductsRequest,
  listAllProductsRequest,
  createProductRequest,
  updateProductRequest,
  updateProductStatusRequest,
  deleteProductRequest,
} from '../api/productApi';
import { getAccessToken } from '../api/tokenStore';
import {
  createReservationRequest,
  myReservationsRequest,
  cancelReservationRequest,
} from '../api/reservationApi';

export const ProductContext = createContext();

export const RESERVATION_DEADLINE = '12:00';
export const PICKUP_START = '18:30';
export const PICKUP_END = '21:30';

const getMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export const isToday = (dateValue) => {
  const today = new Date().toISOString().split('T')[0];
  return dateValue === today;
};

export const isBeforeReservationDeadline = (dateValue = new Date().toISOString().split('T')[0]) => {
  if (!isToday(dateValue)) return true;
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() < getMinutes(RESERVATION_DEADLINE);
};

const RESERVATION_STATUS_MAP = {
  CONFIRMED: 'confirmed',
  PICKED_UP: 'completed',
  CANCELLED: 'cancelled',
  NOT_PICKED_UP: 'not_picked_up',
};

const normalizeReservation = (backendReservation) => ({
  id: backendReservation.id,
  productId: backendReservation.productId,
  productName: backendReservation.productName,
  image: backendReservation.productImageUrl || '',
  quantity: backendReservation.quantity,
  unitPrice: backendReservation.unitPrice,
  price: backendReservation.totalPrice,
  pickupDate: backendReservation.pickupDate,
  pickupTime: backendReservation.pickupTime,
  time: backendReservation.pickupTime,
  status: RESERVATION_STATUS_MAP[backendReservation.status] || backendReservation.status?.toLowerCase(),
  cancellable: backendReservation.cancellable,
  studentId: backendReservation.studentId,
  studentName: backendReservation.studentName,
  studentEmail: backendReservation.studentEmail,
  studentProfilePicture: backendReservation.studentProfilePicture || '',
});

const normalizeProduct = (backendProduct) => ({
  id: backendProduct.id,
  name: backendProduct.name,
  description: backendProduct.description || '',
  ingredients: backendProduct.ingredients || '',
  price: backendProduct.price,
  category: backendProduct.category || '',
  image: backendProduct.imageUrl || '',
  status: backendProduct.status?.toLowerCase(),
  available: backendProduct.available,
  time: backendProduct.availableAt ? backendProduct.availableAt.slice(0, 5) : '',
  quantity: backendProduct.quantity,
  dietary: backendProduct.dietaryTags ? [...backendProduct.dietaryTags] : [],
});

const toProductRequest = (product) => ({
  name: product.name,
  description: product.description || '',
  ingredients: product.ingredients || '',
  price: Number(product.price),
  category: product.category || '',
  imageUrl: product.image || null,
  status: product.status ? product.status.toUpperCase() : 'ACTIVE',
  quantity: Number(product.quantity),
  availableAt: product.time || null,
  dietaryTags: product.dietary || [],
});

export const ProductProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const userId = user?.id;
  const userRole = user?.role;
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!userId) return [];
      const request = userRole === 'admin' ? listAllProductsRequest : listActiveProductsRequest;
      try {
        const data = await request(getAccessToken());
        return data.map(normalizeProduct);
      } catch {
        return [];
      }
    };

    load().then((list) => {
      if (!cancelled) setProducts(list);
    });

    return () => {
      cancelled = true;
    };
  }, [userId, userRole]);

  const [reservations, setReservations] = useState([]);

  const fetchMyReservations = () => {
    if (!user || user.role !== 'student') return Promise.resolve([]);
    return myReservationsRequest(getAccessToken())
      .then((data) => data.map(normalizeReservation))
      .catch(() => []);
  };

  useEffect(() => {
    let cancelled = false;
    fetchMyReservations().then((list) => {
      if (!cancelled) setReservations(list);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  const addProduct = async (product) => {
    try {
      const data = await createProductRequest(toProductRequest(product), getAccessToken());
      const newProduct = normalizeProduct(data);
      setProducts((prev) => [...prev, newProduct]);
      return { success: true, product: newProduct };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  /**
   * Um payload so com "status" vem do toggle rapido do ProductCard e usa o
   * PATCH dedicado; qualquer outro payload e o formulario completo e exige
   * todos os campos do ProductRequest.
   */
  const updateProduct = async (id, updatedProduct) => {
    const keys = Object.keys(updatedProduct);
    const isStatusOnly = keys.length === 1 && keys[0] === 'status';

    try {
      const data = isStatusOnly
        ? await updateProductStatusRequest(id, updatedProduct.status.toUpperCase(), getAccessToken())
        : await updateProductRequest(id, toProductRequest(updatedProduct), getAccessToken());
      const normalized = normalizeProduct(data);
      setProducts((prev) => prev.map((product) => (product.id === id ? normalized : product)));
      return { success: true, product: normalized };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  /** Soft delete no backend: o produto vira INACTIVE, nao some do historico. */
  const deleteProduct = async (id) => {
    try {
      await deleteProductRequest(id, getAccessToken());
      setProducts((prev) =>
        prev.map((product) =>
          product.id === id ? { ...product, status: 'inactive', available: false } : product
        )
      );
      return { success: true };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  /** Checkout do carrinho inteiro em UMA chamada atomica (e o que o backend espera). */
  const createReservation = async ({ pickupDate, pickupTime, items }) => {
    if (!isBeforeReservationDeadline(pickupDate)) {
      return {
        success: false,
        message: `As reservas para hoje se encerraram às ${RESERVATION_DEADLINE}.`,
      };
    }

    try {
      const data = await createReservationRequest(
        {
          pickupDate,
          pickupTime,
          items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        },
        getAccessToken()
      );
      setReservations((prev) => [...data.map(normalizeReservation), ...prev]);
      return { success: true, reservations: data.map(normalizeReservation) };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  const cancelReservation = async (id) => {
    try {
      const data = await cancelReservationRequest(id, getAccessToken());
      const normalized = normalizeReservation(data);
      setReservations((prev) => prev.map((reservation) => (reservation.id === id ? normalized : reservation)));
      return { success: true, reservation: normalized };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  return (
    <ProductContext.Provider
      value={{
        products,
        reservations,
        addProduct,
        updateProduct,
        deleteProduct,
        createReservation,
        cancelReservation,
        isBeforeReservationDeadline,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};
