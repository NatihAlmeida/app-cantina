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
      className="product-card group flex min-h-[292px] w-full flex-col items-center justify-between p-5 text-center outline-none ring-primary-200 transition focus:ring-4"
    >
      {product.image ? (
        <img
          src={product.image}
          alt={product.name}
          className="h-40 w-40 rounded-lg object-cover transition duration-300 group-hover:scale-[1.02] sm:h-44 sm:w-44"
        />
      ) : (
        <div className="grid h-40 w-40 place-items-center rounded-lg bg-gray-100 text-sm font-bold text-gray-400 sm:h-44 sm:w-44">
          Sem foto
        </div>
      )}

      <div className="mt-4 w-full">
        <h3 className="text-lg font-bold text-gray-900">{product.name}</h3>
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
