import ProductImage from "../ProductImage";
// Chaves sem acento: e o que o backend grava em dietaryTags (fonte da verdade).
const tagClass = {
  'CONTEM GLUTEN': 'tag-gluten',
  'CONTEM LACTOSE': 'tag-lactose',
  'SEM GLUTEN': 'tag-sem-gluten',
  'SEM LACTOSE': 'tag-sem-lactose',
  'SEM ACUCAR': 'tag-sem-acucar',
};

export default function StudentProductCard({ product, onOpenDetails }) {
  return (
    <button
      type="button"
      onClick={() => onOpenDetails(product)}
      className="product-card group flex min-h-[340px] w-full flex-col items-center justify-between p-4 text-center outline-none ring-primary-200 transition focus:ring-4 sm:p-5"
    >
      {product.image ? (
        <div className="flex h-52 w-full max-w-[15rem] items-center justify-center overflow-hidden rounded-2xl bg-primary-50 p-3 sm:h-56">
          <ProductImage
            src={product.image}
            alt={product.name}
            className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="grid h-52 w-full max-w-[15rem] place-items-center rounded-2xl bg-primary-50 text-sm font-bold text-gray-400 sm:h-56">
          Sem foto
        </div>
      )}

      <div className="mt-4 w-full">
        <h3 className="break-words text-lg font-bold text-gray-900">{product.name}</h3>
        <p className="mt-3 text-xl font-extrabold text-primary-700">
          R$ {product.price.toFixed(2).replace('.', ',')}
        </p>

        <div className="mt-4 flex min-h-7 flex-wrap justify-center gap-2">
          {product.dietary?.map((tag) => (
            <span key={tag} className={tagClass[tag] || 'tag-sem-gluten'}>
              {tag}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}
