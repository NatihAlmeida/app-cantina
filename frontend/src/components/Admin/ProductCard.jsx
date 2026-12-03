import ProductImage from "../ProductImage";
import { useContext, useState } from 'react';
import { FaEdit, FaTrash, FaToggleOff, FaToggleOn } from 'react-icons/fa';
import { ProductContext } from '../../context/ProductContext';
import Modal from '../UI/Modal';
import ProductForm from './ProductForm';

export default function ProductCard({ product }) {
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const { updateProduct, deleteProduct } = useContext(ProductContext);

  const toggleStatus = async () => {
    const nextStatus = product.status === 'active' ? 'inactive' : 'active';
    const result = await updateProduct(product.id, { status: nextStatus });
    setError(result.success ? '' : result.message);
  };

  const handleDelete = async () => {
    if (!window.confirm(`Tem certeza que deseja remover ${product.name}?`)) return;

    const result = await deleteProduct(product.id);
    setError(result.success ? '' : result.message);
  };

  return (
    <>
      <article className="flex flex-col gap-4 rounded-2xl bg-gray-50 p-4 transition hover:bg-white hover:shadow-md sm:flex-row sm:items-center">
        {product.image ? (
          <ProductImage src={product.image} alt={product.name} className="h-28 w-full rounded-xl bg-primary-50 p-2 object-contain sm:h-20 sm:w-20" />
        ) : (
          <div className="grid h-28 w-full place-items-center rounded-xl bg-primary-50 text-xs font-bold text-gray-400 sm:h-20 sm:w-20">
            Sem foto
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-extrabold text-gray-900">{product.name}</h3>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                product.status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {product.status === 'active' ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            R$ {product.price.toFixed(2).replace('.', ',')} • {product.category} • {product.time}
          </p>
          <p className="text-xs font-semibold text-gray-400">Estoque: {product.quantity} un</p>
          {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex">
          <IconButton onClick={toggleStatus} label="Alternar disponibilidade">
            {product.status === 'active' ? (
              <FaToggleOn className="text-xl text-green-600" />
            ) : (
              <FaToggleOff className="text-xl text-gray-400" />
            )}
          </IconButton>
          <IconButton onClick={() => setIsEditing(true)} label="Editar produto">
            <FaEdit className="text-blue-600" />
          </IconButton>
          <IconButton onClick={handleDelete} label="Remover produto">
            <FaTrash className="text-red-600" />
          </IconButton>
        </div>
      </article>

      <Modal isOpen={isEditing} onClose={() => setIsEditing(false)} title="Editar Produto">
        <ProductForm productToEdit={product} onClose={() => setIsEditing(false)} />
      </Modal>
    </>
  );
}

function IconButton({ children, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid h-11 min-w-11 place-items-center rounded-xl bg-white text-gray-600 shadow-sm transition hover:bg-gray-100"
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
