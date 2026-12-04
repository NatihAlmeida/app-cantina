import ProductImage from "../ProductImage";
import { useContext, useEffect, useState } from 'react';
import {
  FaBox,
  FaChartBar,
  FaChartLine,
  FaCheckCircle,
  FaClock,
  FaPlus,
  FaSearch,
  FaStore,
  FaUnlock,
  FaUserSlash,
  FaUsers,
} from 'react-icons/fa';
import { getAccessToken } from '../../api/tokenStore';
import { ProductContext } from '../../context/ProductContext';
import { dashboardSalesByProductRequest, dashboardStatsRequest } from '../../api/dashboardApi';
import {
  searchReservationsRequest,
  markPickedUpRequest,
  markNotPickedUpRequest,
} from '../../api/reservationApi';
import { listStudentsRequest, unblockStudentRequest } from '../../api/studentAdminApi';
import Header from '../UI/Header';
import AdminNav from './Sidebar';
import ProductForm from './ProductForm';
import ProductList from './ProductList';
import { groupReservationsByStudentAndPickup } from '../../utils/reservationGroups';

const RESERVATION_STATUS_TO_BACKEND = {
  confirmed: 'CONFIRMED',
  completed: 'PICKED_UP',
  cancelled: 'CANCELLED',
  not_picked_up: 'NOT_PICKED_UP',
};

const RESERVATION_STATUS_FROM_BACKEND = {
  CONFIRMED: 'confirmed',
  PICKED_UP: 'completed',
  CANCELLED: 'cancelled',
  NOT_PICKED_UP: 'not_picked_up',
};

const normalizeReservation = (r) => ({
  id: r.id,
  productName: r.productName,
  image: r.productImageUrl || '',
  quantity: r.quantity,
  price: r.totalPrice,
  pickupDate: r.pickupDate,
  pickupTime: r.pickupTime,
  status: RESERVATION_STATUS_FROM_BACKEND[r.status] || r.status?.toLowerCase(),
  studentId: r.studentId,
  studentName: r.studentName,
  studentEmail: r.studentEmail,
  studentProfilePicture: r.studentProfilePicture || '',
});

const statusLabels = {
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
  completed: 'Retirada',
  not_picked_up: 'Não retirada',
  expired: 'Expirada',
  blocked: 'Bloqueada',
};

const statusClasses = {
  confirmed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-700',
  completed: 'bg-slate-100 text-slate-700',
  not_picked_up: 'bg-orange-100 text-orange-800',
  expired: 'bg-orange-100 text-orange-800',
  blocked: 'bg-red-100 text-red-800',
};

const formatCurrency = (value) => `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
const formatDate = (value) => {
  if (!value) return 'Data não informada';
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
};

export default function AdminDashboard() {
  const { products } = useContext(ProductContext);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [salesReport, setSalesReport] = useState(null);
  const [salesReportError, setSalesReportError] = useState('');
  const [students, setStudents] = useState([]);
  const [reservationSearch, setReservationSearch] = useState('');
  const [reservationStatus, setReservationStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [reservationPage, setReservationPage] = useState({ content: [], totalPages: 1 });
  const [reportFilters, setReportFilters] = useState({
    startDate: '',
    endDate: '',
    productId: '',
  });
  const [reportRefreshKey, setReportRefreshKey] = useState(0);

  const loadStats = () => {
    dashboardStatsRequest(getAccessToken())
      .then(setStats)
      .catch(() => {});
  };

  const loadStudents = () => {
    listStudentsRequest(getAccessToken())
      .then(setStudents)
      .catch(() => {});
  };

  useEffect(() => {
    loadStats();
    loadStudents();
  }, []);

  useEffect(() => {
    if (activeTab !== 'reports') return undefined;

    let cancelled = false;
    dashboardSalesByProductRequest(getAccessToken(), reportFilters)
      .then((result) => {
        if (!cancelled) setSalesReport(result);
      })
      .catch((error) => {
        if (!cancelled) {
          setSalesReport([]);
          setSalesReportError(error?.message || 'Não foi possível carregar o relatório.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, reportFilters, reportRefreshKey]);

  const resetSalesReport = () => {
    setSalesReport(null);
    setSalesReportError('');
  };

  const selectTab = (nextTab) => {
    if (nextTab === activeTab) return;
    if (nextTab === 'reports') resetSalesReport();
    setActiveTab(nextTab);
  };

  const updateReportFilter = (field, value) => {
    resetSalesReport();
    setReportFilters((current) => ({ ...current, [field]: value }));
  };

  const clearReportFilters = () => {
    resetSalesReport();
    setReportFilters({ startDate: '', endDate: '', productId: '' });
  };

  const refreshSalesReport = () => {
    resetSalesReport();
    setReportRefreshKey((current) => current + 1);
  };

  const loadReservationsPage = () => {
    searchReservationsRequest(
      {
        search: reservationSearch,
        status: reservationStatus === 'all' ? undefined : RESERVATION_STATUS_TO_BACKEND[reservationStatus],
        page: page - 1,
        size: 50,
      },
      getAccessToken()
    )
      .then((result) =>
        setReservationPage({
          content: result.content.map(normalizeReservation),
          totalPages: Math.max(1, result.totalPages),
        })
      )
      .catch(() => setReservationPage({ content: [], totalPages: 1 }));
  };

  useEffect(() => {
    if (activeTab === 'reservations') loadReservationsPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, reservationSearch, reservationStatus, page]);

  const markNotPickedUp = async (reservation) => {
    try {
      await markNotPickedUpRequest(reservation.id, getAccessToken());
      loadReservationsPage();
      loadStats();
      loadStudents();
    } catch {
      // melhor esforco: a listagem so nao atualiza, o admin pode tentar de novo
    }
  };

  const markPickedUp = async (reservation) => {
    try {
      await markPickedUpRequest(reservation.id, getAccessToken());
      loadReservationsPage();
      loadStats();
    } catch {
      // idem
    }
  };

  const handleUnblock = async (student) => {
    try {
      await unblockStudentRequest(student.id, getAccessToken());
      loadStudents();
      loadStats();
    } catch {
      // idem
    }
  };

  return (
    <div className="min-h-screen bg-cantina-beige">
      <Header title="Cantina do Neném" />
      <AdminNav activeTab={activeTab} setActiveTab={selectTab} />
      <main className="p-4 sm:p-6 lg:p-8">
        {activeTab === 'dashboard' && (
          <>
            <StatsGrid stats={stats || {}} />
            <ShortcutsRow students={students} setActiveTab={selectTab} />
          </>
        )}

        {activeTab === 'products' && <ProductList />}
        {activeTab === 'newProduct' && <ProductForm />}
        {activeTab === 'reservations' && (
          <ReservationManager
            reservations={reservationPage.content}
            search={reservationSearch}
            setSearch={setReservationSearch}
            status={reservationStatus}
            setStatus={setReservationStatus}
            page={page}
            setPage={setPage}
            totalPages={reservationPage.totalPages}
            onPickedUp={markPickedUp}
            onNotPickedUp={markNotPickedUp}
          />
        )}
        {activeTab === 'students' && <StudentsPanel students={students} onUnblock={handleUnblock} />}
        {activeTab === 'reports' && (
          <SalesReport
            items={salesReport || []}
            loading={salesReport === null}
            products={products}
            filters={reportFilters}
            onFilterChange={updateReportFilter}
            onClearFilters={clearReportFilters}
            onRefresh={refreshSalesReport}
            error={salesReportError}
          />
        )}
      </main>
    </div>
  );
}

function StatsGrid({ stats }) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Produtos Ativos" value={stats.activeProducts} icon={<FaStore />} />
      <StatCard label="Retiradas Pendentes" value={stats.pendingPickups} icon={<FaClock />} />
      <StatCard label="Receita" value={formatCurrency(stats.revenue)} icon={<FaChartLine />} />
      <StatCard label="Alunos Bloqueados" value={stats.blockedStudents} icon={<FaUserSlash />} />
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <article className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition hover:border-primary-100 hover:shadow-md">
      <div className="flex min-h-16 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold leading-snug text-gray-500">{label}</p>
          <p className="mt-1 break-words text-2xl font-extrabold text-gray-900">{value}</p>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-50 text-lg text-primary-700">
          {icon}
        </div>
      </div>
    </article>
  );
}

function ShortcutsRow({ students, setActiveTab }) {
  const blockedStudents = students.filter((student) => student.blocked).length;

  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-lg font-extrabold text-gray-900">Atalhos</h2>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardShortcut
          icon={<FaBox />}
          label="Ver reservas"
          description="Acompanhar retiradas e status."
          onClick={() => setActiveTab('reservations')}
        />
        <DashboardShortcut
          icon={<FaUsers />}
          label="Ver alunos"
          description={`${students.length} aluno(s), ${blockedStudents} bloqueado(s).`}
          onClick={() => setActiveTab('students')}
        />
        <DashboardShortcut
          icon={<FaPlus />}
          label="Novo produto"
          description="Cadastrar item no cardápio."
          onClick={() => setActiveTab('newProduct')}
        />
        <DashboardShortcut
          icon={<FaChartBar />}
          label="Relatório de vendas"
          description="Ver quantidade vendida por produto."
          onClick={() => setActiveTab('reports')}
        />
      </div>
    </section>
  );
}

function DashboardShortcut({ icon, label, description, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3 text-left transition hover:border-primary-100 hover:bg-primary-50"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-primary-700 shadow-sm transition group-hover:bg-primary-700 group-hover:text-white">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-extrabold text-gray-900">{label}</span>
        <span className="block text-sm leading-snug text-gray-500">{description}</span>
      </span>
    </button>
  );
}

function ReservationManager({
  reservations,
  search,
  setSearch,
  status,
  setStatus,
  page,
  setPage,
  totalPages,
  onPickedUp,
  onNotPickedUp,
}) {
  const reservationGroups = groupReservationsByStudentAndPickup(reservations);

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">Gerenciar Reservas</h2>
          <p className="text-sm text-gray-500">Acompanhe alunos, produtos, status e retiradas.</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_180px]">
          <label className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar reserva..."
              className="h-11 w-full rounded-xl border border-gray-200 pl-10 pr-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </label>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-primary-500"
          >
            <option value="all">Todos</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {reservationGroups.length === 0 ? (
        <p className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">Nenhuma reserva encontrada.</p>
      ) : (
        <div className="space-y-4">
          {reservationGroups.map((group) => (
            <article key={group.key} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-gray-200 pb-3">
                <Avatar src={group.studentProfilePicture} name={group.studentName} />
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-gray-900">{group.studentName || 'Aluno'}</p>
                  <p className="truncate text-xs text-gray-500">{group.studentEmail || 'E-mail não informado'}</p>
                  <p className="mt-1 text-xs text-gray-500">Retirada: {formatDate(group.pickupDate)} às {group.pickupTime || 'horário não informado'}</p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-gray-600">
                  {group.reservations.length} {group.reservations.length === 1 ? 'item' : 'itens'}
                </span>
              </div>
              <div className="space-y-3">
                {group.reservations.map((reservation) => (
                  <ReservationRow
                    key={reservation.id}
                    reservation={reservation}
                    onPickedUp={() => onPickedUp(reservation)}
                    onNotPickedUp={() => onNotPickedUp(reservation)}
                  />
                ))}
              </div>
              <div className="mt-4 flex justify-end border-t border-gray-200 pt-3">
                <p className="text-sm font-bold text-gray-800">
                  Total do pedido: {formatCurrency(group.reservations.reduce((sum, item) => sum + Number(item.price || 0), 0))}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setPage(Math.max(1, page - 1))}
          disabled={page === 1}
          className="btn-secondary disabled:opacity-50"
        >
          Anterior
        </button>
        <span className="text-sm font-bold text-gray-500">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => setPage(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="btn-secondary disabled:opacity-50"
        >
          Próxima
        </button>
      </div>
    </section>
  );
}

function ReservationRow({ reservation, onPickedUp, onNotPickedUp }) {
  return (
    <article className="grid gap-4 rounded-xl border border-gray-100 bg-white p-3 lg:grid-cols-[1fr_auto] lg:items-center">
      <div className="flex items-center gap-3">
        {reservation.image && (
          <ProductImage src={reservation.image} alt={reservation.productName} className="h-14 w-14 shrink-0 rounded-xl bg-primary-50 p-1 object-contain" />
        )}
        <div>
          <p className="font-bold text-gray-900">{reservation.productName}</p>
          <p className="text-sm text-gray-500">
            {reservation.quantity} un • {formatCurrency(reservation.price)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            statusClasses[reservation.status] || 'bg-gray-100 text-gray-800'
          }`}
        >
          {statusLabels[reservation.status] || 'Confirmada'}
        </span>
        {reservation.status === 'confirmed' && (
          <>
            <button type="button" onClick={onPickedUp} className="btn-secondary">
              <FaCheckCircle />
              Retirada
            </button>
            <button type="button" onClick={onNotPickedUp} className="btn-secondary text-orange-700">
              Não retirada
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function SalesReport({ items, loading, products, filters, onFilterChange, onClearFilters, onRefresh, error }) {
  const maxSold = Math.max(1, ...items.map((item) => Number(item.quantitySold || 0)));
  const totalSold = items.reduce((sum, item) => sum + Number(item.quantitySold || 0), 0);
  const totalRevenue = items.reduce((sum, item) => sum + Number(item.revenue || 0), 0);

  return (
    <section className="rounded-2xl border border-primary-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">Relatório de vendas por produto</h2>
          <p className="mt-1 text-sm text-gray-500">
            Considera somente reservas marcadas como retiradas. Os valores são consultados no banco de dados.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {!loading && items.length > 0 && (
            <div className="text-sm font-semibold text-gray-600 sm:text-right">
              <p>{totalSold} unidade(s) vendida(s)</p>
              <p>{formatCurrency(totalRevenue)} em vendas concluídas</p>
            </div>
          )}
          <button type="button" onClick={onRefresh} className="btn-secondary">
            Atualizar relatório
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 rounded-2xl bg-primary-50/70 p-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.2fr_auto] xl:items-end">
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-gray-600">Data inicial da retirada</span>
          <input
            type="date"
            value={filters.startDate}
            max={filters.endDate || undefined}
            onChange={(event) => onFilterChange('startDate', event.target.value)}
            className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-gray-600">Data final da retirada</span>
          <input
            type="date"
            value={filters.endDate}
            min={filters.startDate || undefined}
            onChange={(event) => onFilterChange('endDate', event.target.value)}
            className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-gray-600">Produto</span>
          <select
            value={filters.productId}
            onChange={(event) => onFilterChange('productId', event.target.value)}
            className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          >
            <option value="">Todos os produtos</option>
            {[...products]
              .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
              .map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}{product.status === 'inactive' ? ' (inativo)' : ''}
                </option>
              ))}
          </select>
        </label>
        <button type="button" onClick={onClearFilters} className="btn-secondary h-11">
          Limpar filtros
        </button>
      </div>

      {error && !loading && (
        <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          Não foi possível aplicar o filtro: {error}
        </p>
      )}
      {loading ? (
        <p className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">Atualizando relatório...</p>
      ) : error ? null : items.length === 0 ? (
        <p className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
          Nenhuma retirada encontrada para os filtros selecionados.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {items.map((item) => {
            const sold = Number(item.quantitySold || 0);
            const width = `${Math.max(4, (sold / maxSold) * 100)}%`;

            return (
              <article key={`${item.productId}-${item.productName}`} className="rounded-xl border border-gray-100 p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-extrabold text-gray-900">{item.productName}</p>
                    <p className="text-xs font-semibold text-gray-500">{formatCurrency(item.revenue)}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-primary-50 px-3 py-1 text-sm font-extrabold text-primary-800">
                    {sold} un.
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-100" aria-label={`${sold} unidades vendidas`}>
                  <div className="h-full rounded-full bg-primary-600" style={{ width }} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function StudentsPanel({ students, onUnblock }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-xl font-extrabold text-gray-900">Alunos</h2>
      <div className="mt-4 space-y-3">
        {students.length === 0 ? (
          <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">Nenhum aluno cadastrado.</p>
        ) : (
          students.map((student) => (
            <div key={student.id} className="flex flex-col gap-3 rounded-xl bg-gray-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Avatar src={student.profilePicture} name={student.name} />
                <div>
                  <p className="font-bold text-gray-900">{student.name}</p>
                  <p className="text-xs text-gray-500">{student.email}</p>
                  <p className="text-xs font-semibold text-gray-500">{student.absences || 0} ausência(s)</p>
                </div>
              </div>
              {student.blocked ? (
                <button type="button" onClick={() => onUnblock(student)} className="btn-primary">
                  <FaUnlock />
                  Desbloquear
                </button>
              ) : (
                <span className="w-fit rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                  Liberado
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function Avatar({ src, name }) {
  return (
    <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-100 text-sm font-extrabold text-primary-800">
      {src ? <img src={src} alt={name || 'Perfil'} className="h-full w-full object-cover" /> : (name || 'A').slice(0, 1)}
    </div>
  );
}
