import { compressImage } from "../../utils/compressImage";
import ProductImage from "../ProductImage";
import { useContext, useMemo, useState } from 'react';
import { FaCloudUploadAlt, FaMinus, FaPlus } from 'react-icons/fa';
import { ProductContext } from '../../context/ProductContext';
import RequiredLabel from '../UI/RequiredLabel';

const emptyProduct = {
  name: '',
  description: '',
  price: '',
  category: 'Salgados',
  image: '',
  status: 'active',
  available: true,
  time: '11:00',
  quantity: 10,
  dietary: [],
};

// "9,50" a partir de "9.5"/9.5 — sempre com 2 casas e separador de milhar.
const formatPriceDisplay = (priceValue) => {
  const [intPart, decPart] = Number(priceValue || 0).toFixed(2).split('.');
  return `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decPart}`;
};

// So digitos, deslocando da direita pra esquerda (mascara de moeda: "950" -> "9,50").
const digitsToPriceValue = (digits) => (digits ? (Number(digits) / 100).toFixed(2) : '');

const categories = ['Salgados', 'Doces', 'Bebidas', 'Lanches'];
// Valores sem acento: e o que o backend grava em dietaryTags (fonte da verdade).
const dietaryOptions = [
  { value: 'CONTEM GLUTEN', label: 'CONTÉM GLÚTEN' },
  { value: 'CONTEM LACTOSE', label: 'CONTÉM LACTOSE' },
  { value: 'SEM GLUTEN', label: 'SEM GLÚTEN' },
  { value: 'SEM LACTOSE', label: 'SEM LACTOSE' },
  { value: 'SEM ACUCAR', label: 'SEM AÇÚCAR' },
];

export default function ProductForm({ productToEdit, onClose }) {
  const { addProduct, updateProduct } = useContext(ProductContext);
  const [formData, setFormData] = useState(() =>
    productToEdit
      ? {
          ...emptyProduct,
          ...productToEdit,
          price: productToEdit.price?.toString() || '',
        }
      : emptyProduct
  );
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');

  const imagePreview = useMemo(() => formData.image || '', [formData.image]);

  const validate = () => {
    const nextErrors = {};
    if (!formData.name.trim()) nextErrors.name = 'Informe o nome do produto.';
    if (!formData.description.trim()) nextErrors.description = 'Informe uma descrição.';
    if (!formData.price || Number(formData.price) <= 0) nextErrors.price = 'Informe um preço válido.';
    if (Number(formData.quantity) < 0) nextErrors.quantity = 'Quantidade não pode ser negativa.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    if (!validate()) return;

    const productData = {
      ...formData,
      price: Number(formData.price),
      quantity: Number(formData.quantity),
    };

    const result = productToEdit
      ? await updateProduct(productToEdit.id, productData)
      : await addProduct(productData);

    if (!result.success) {
      setErrors({ submit: result.message });
      return;
    }

    if (productToEdit) {
      setSuccess('Produto atualizado com sucesso.');
    } else {
      setFormData(emptyProduct);
      setSuccess('Produto adicionado com sucesso.');
    }

    onClose?.();
  };

  const updateField = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateField('image', reader.result);
    compressImage(file).then((optimized) => reader.readAsDataURL(optimized));
  };

  const toggleDietary = (option) => {
    setFormData((current) => ({
      ...current,
      dietary: current.dietary.includes(option)
        ? current.dietary.filter((item) => item !== option)
        : [...current.dietary, option],
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Field label="Nome do Produto" required error={errors.name}>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => updateField('name', e.target.value)}
              className="input-field"
              required
            />
          </Field>

          <Field label="Descrição" required error={errors.description}>
            <textarea
              rows="5"
              value={formData.description}
              onChange={(e) => updateField('description', e.target.value)}
              className="input-field min-h-32 resize-y"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Preço (R$)" required error={errors.price}>
              <input
                type="text"
                inputMode="numeric"
                placeholder="0,00"
                value={formData.price === '' ? '' : formatPriceDisplay(formData.price)}
                onChange={(e) =>
                  updateField('price', digitsToPriceValue(e.target.value.replace(/\D/g, '')))
                }
                className="input-field"
                required
              />
            </Field>

            <Field label="Horário de preparo">
              <input
                type="time"
                value={formData.time}
                onChange={(e) => updateField('time', e.target.value)}
                className="input-field"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Categoria" required>
              <select
                value={formData.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="input-field"
                required
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </Field>

            <Field label="Quantidade" required error={errors.quantity}>
              <div className="flex h-12 rounded-xl border border-gray-200 bg-white">
                <button
                  type="button"
                  onClick={() => updateField('quantity', Math.max(0, Number(formData.quantity) - 1))}
                  className="grid w-12 place-items-center text-gray-600 hover:text-primary-700"
                  aria-label="Diminuir quantidade"
                >
                  <FaMinus />
                </button>
                <input
                  type="number"
                  min="0"
                  value={formData.quantity}
                  onChange={(e) => updateField('quantity', e.target.value)}
                  className="w-full border-0 text-center font-bold outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => updateField('quantity', Number(formData.quantity) + 1)}
                  className="grid w-12 place-items-center text-gray-600 hover:text-primary-700"
                  aria-label="Aumentar quantidade"
                >
                  <FaPlus />
                </button>
              </div>
            </Field>
          </div>
        </div>

        <div className="space-y-4">
          <Field label="Imagem do produto">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className="flex min-h-52 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary-200 bg-primary-50/50 p-4 text-center transition hover:border-primary-500"
            >
              {imagePreview ? (
                <ProductImage
                  src={imagePreview}
                  alt="Prévia do produto"
                  className="h-44 w-full rounded-xl bg-white p-2 object-contain"
                />
              ) : (
                <>
                  <FaCloudUploadAlt className="text-4xl text-primary-600" />
                  <span className="mt-3 text-sm font-bold text-gray-700">
                    Arraste uma imagem ou toque para escolher
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
            <input
              type="text" inputMode="url" pattern="(https?://[^\s]+|data:image/[^\s]+|/api/v1/products/[0-9]+/image\?v=[0-9a-f]+)"
              placeholder="Ou cole uma URL da imagem"
              value={formData.image.startsWith('data:') ? '' : formData.image}
              onChange={(e) => updateField('image', e.target.value)}
              className="input-field mt-3"
            />
          </Field>

          <div>
            <span className="text-sm font-bold text-gray-700">Selos alimentares</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {dietaryOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => toggleDietary(option.value)}
                  className={`rounded-full px-3 py-2 text-xs font-bold transition ${
                    formData.dietary.includes(option.value)
                      ? 'bg-primary-700 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-primary-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {errors.submit && <p className="mt-4 text-sm font-bold text-red-600">{errors.submit}</p>}
      {success && <p className="mt-4 text-sm font-bold text-emerald-700">{success}</p>}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onClose && (
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancelar
          </button>
        )}
        <button type="submit" className="btn-primary min-h-12 sm:min-w-48">
          {productToEdit ? 'Atualizar Produto' : 'Adicionar Produto'}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, required = false, children }) {
  return (
    <label className="block">
      {required ? (
        <RequiredLabel className="text-sm font-bold text-gray-700">{label}</RequiredLabel>
      ) : (
        <span className="text-sm font-bold text-gray-700">{label}</span>
      )}
      <div className="mt-2">{children}</div>
      {error && <p className="mt-1 text-xs font-bold text-red-600">{error}</p>}
    </label>
  );
}
