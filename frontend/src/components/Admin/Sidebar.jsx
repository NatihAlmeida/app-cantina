import { useState } from 'react';
import { FaBars, FaBox, FaChartBar, FaHome, FaPlus, FaTimes, FaUserGraduate, FaUtensils } from 'react-icons/fa';

const adminMenuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: <FaHome /> },
  { id: 'products', label: 'Produtos', icon: <FaUtensils /> },
  { id: 'newProduct', label: 'Novo Produto', icon: <FaPlus /> },
  { id: 'reservations', label: 'Reservas', icon: <FaBox /> },
  { id: 'reports', label: 'Relatório', icon: <FaChartBar /> },
  { id: 'students', label: 'Alunos', icon: <FaUserGraduate /> },
];

export default function AdminNav({ activeTab, setActiveTab }) {
  const [open, setOpen] = useState(false);
  const activeLabel = adminMenuItems.find((item) => item.id === activeTab)?.label || 'Dashboard';

  const selectTab = (id) => {
    setActiveTab(id);
    setOpen(false);
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 shadow-sm sm:px-6">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-primary-50 hover:text-primary-700"
          aria-label="Abrir menu"
        >
          <FaBars />
        </button>
        <h1 className="text-lg font-extrabold text-gray-900">{activeLabel}</h1>
      </div>

      {open && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/50 animate-fadeIn"
            onClick={() => setOpen(false)}
          />
          <nav className="fixed left-0 top-0 z-50 flex h-full w-72 flex-col bg-white shadow-2xl animate-slideInLeft">
            <div className="flex items-center justify-between border-b p-4">
              <h2 className="text-lg font-extrabold text-gray-900">Menu</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 hover:bg-gray-100"
                aria-label="Fechar menu"
              >
                <FaTimes />
              </button>
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto p-4">
              {adminMenuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-bold transition ${
                    activeTab === item.id
                      ? 'bg-primary-700 text-white shadow-md shadow-primary-900/10'
                      : 'text-gray-600 hover:bg-primary-50 hover:text-primary-800'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </nav>
        </>
      )}
    </>
  );
}
