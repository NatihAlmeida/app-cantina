import { useRef, useEffect, useState } from 'react';

// id sem acento: e o que o backend grava em dietaryTags (fonte da verdade).
const filters = [
  { id: 'all', label: 'Todos' },
  { id: 'SEM GLUTEN', label: 'Sem Glúten' },
  { id: 'SEM LACTOSE', label: 'Sem Lactose' },
  { id: 'SEM ACUCAR', label: 'Sem Açúcar' },
];

export default function FilterBar({
  selectedDietary,
  setSelectedDietary,
  sortOrder,
  setSortOrder,
}) {
  const containerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Detecta se ha scroll disponivel
  const checkScroll = () => {
    if (!containerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('scroll', checkScroll);
    window.addEventListener('resize', checkScroll);

    return () => {
      container.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  // Touch/mouse drag para scroll suave no mobile
  const handleMouseDown = (e) => {
    if (!containerRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - containerRef.current.offsetLeft);
    setScrollLeft(containerRef.current.scrollLeft);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !containerRef.current) return;
    e.preventDefault();
    const x = e.pageX - containerRef.current.offsetLeft;
    const walk = (x - startX) * 0.5; // Reduce drag sensitivity
    containerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e) => {
    if (!containerRef.current) return;
    setIsDragging(true);
    setStartX(e.touches[0].pageX - containerRef.current.offsetLeft);
    setScrollLeft(containerRef.current.scrollLeft);
  };

  const handleTouchMove = (e) => {
    if (!isDragging || !containerRef.current) return;
    const x = e.touches[0].pageX - containerRef.current.offsetLeft;
    const walk = (x - startX) * 0.5;
    containerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, startX, scrollLeft]);

  return (
    <div className="space-y-3">
      {/* Sort dropdown */}
      <div>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className="h-11 rounded-full border border-gray-300 bg-white px-5 text-sm font-semibold text-gray-800 outline-none transition hover:border-primary-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
        >
          <option value="default">Ordenar por</option>
          <option value="price-asc">Menor Preço</option>
          <option value="price-desc">Maior Preço</option>
        </select>
      </div>

      {/* Filter carousel com drag handle melhorado */}
      <div className="relative">
        {/* Scroll container com melhor altura do drag handle */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          className={`flex gap-3 overflow-x-auto pb-4 sm:flex-wrap sm:overflow-visible sm:pb-0 ${
            isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
          }`}
          style={{
            scrollBehavior: 'smooth',
            WebkitOverflowScrolling: 'touch', // iOS smooth scroll
          }}
        >
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setSelectedDietary(filter.id)}
              className={`h-11 shrink-0 rounded-full px-5 text-sm font-semibold transition-all ${
                selectedDietary === filter.id
                  ? 'bg-primary-700 text-white shadow-sm'
                  : 'border border-gray-300 bg-white text-gray-700 hover:border-primary-400 hover:text-primary-700'
              }`}
              onMouseDown={(e) => e.stopPropagation()} // Nao inicia drag em clique de botao
              onTouchStart={(e) => e.stopPropagation()}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Scrollbar visual melhorado no mobile */}
        <style>{`
          @media (max-width: 640px) {
            div:has(+ style)::-webkit-scrollbar {
              height: 8px;
            }
            div:has(+ style)::-webkit-scrollbar-track {
              background: transparent;
            }
            div:has(+ style)::-webkit-scrollbar-thumb {
              background: #d1d5db;
              border-radius: 4px;
            }
            div:has(+ style)::-webkit-scrollbar-thumb:hover {
              background: #9ca3af;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
