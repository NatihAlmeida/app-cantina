import ProductImage from "../ProductImage";
import { useState } from 'react';
import { FaSearch } from 'react-icons/fa';

export default function SearchBar({ searchTerm, setSearchTerm, results = [], onSelectResult }) {
  const [focused, setFocused] = useState(false);
  const showDropdown = focused && searchTerm.trim() !== '';

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setFocused(true)}
        className="absolute right-5 top-1/2 -translate-y-1/2 text-white/85 transition hover:text-white"
        aria-label="Buscar"
      >
        <FaSearch />
      </button>
      <input
        type="text"
        placeholder="O que você procura?"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        className="h-11 w-full rounded-full border-0 bg-white/20 px-5 pr-12 text-sm text-white placeholder:text-white/75 outline-none ring-1 ring-white/10 transition focus:bg-white/25 focus:ring-white/25"
      />

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl bg-white p-2 text-left shadow-2xl">
          {results.length === 0 ? (
            <p className="p-3 text-sm text-gray-500">
              Nenhum produto encontrado para &ldquo;{searchTerm}&rdquo;.
            </p>
          ) : (
            results.map((product) => (
              <button
                key={product.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelectResult?.(product);
                  setFocused(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-gray-50"
              >
                {product.image ? (
                  <ProductImage
                    src={product.image}
                    alt={product.name}
                    className="h-11 w-11 shrink-0 rounded-lg bg-primary-50 p-1 object-contain"
                  />
                ) : (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-gray-100 text-[9px] font-bold text-gray-400">
                    Sem foto
                  </div>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-bold text-gray-900">{product.name}</span>
                  <span className="block text-xs text-gray-500">
                    R$ {Number(product.price).toFixed(2).replace('.', ',')}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
