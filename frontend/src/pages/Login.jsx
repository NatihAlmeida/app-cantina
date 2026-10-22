import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaEnvelope, FaLock, FaShieldAlt } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import RequiredLabel from '../components/UI/RequiredLabel';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showAdminModal, setShowAdminModal] = useState(false);
  const { login, loading } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Informe seu e-mail.');
      return;
    }
    if (!password) {
      setError('Informe sua senha.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    const result = await login(email, password, 'student');
    if (result.success) {
      navigate('/dashboard', { replace: true });
    } else {
      setError(result.message);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#FF8759,#D6420F_52%,#A8330C)] px-4 py-8">
      <section className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-7 text-center">
          <h1 className="text-3xl font-extrabold text-primary-700">Cantina do Neném</h1>
          <p className="mt-2 text-sm text-gray-500">Acesse sua área de reservas</p>
        </div>

        <form onSubmit={handleStudentLogin} className="space-y-4">
          <label className="block">
            <RequiredLabel className="mb-1 block text-xs font-bold uppercase text-gray-600">E-mail</RequiredLabel>
            <div className="relative">
              <FaEnvelope className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-primary-700" />
              <input
                type="email"
                className="h-14 w-full rounded-xl border-0 bg-gray-100 pl-12 pr-4 text-base text-gray-700 outline-none ring-2 ring-transparent transition placeholder:text-gray-500 focus:bg-white focus:ring-primary-200"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </label>

          <label className="block">
            <RequiredLabel className="mb-1 block text-xs font-bold uppercase text-gray-600">Senha</RequiredLabel>
            <div className="relative">
              <FaLock className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-primary-700" />
              <input
                type="password"
                className="h-14 w-full rounded-xl border-0 bg-gray-100 pl-12 pr-4 text-base text-gray-700 outline-none ring-2 ring-transparent transition placeholder:text-gray-500 focus:bg-white focus:ring-primary-200"
                placeholder="Sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/cadastro"
              className="text-sm font-bold text-primary-700 transition hover:text-primary-900"
            >
              Criar conta de aluno
            </Link>
            <Link
              to="/esqueci-senha"
              className="text-sm font-bold text-primary-700 transition hover:text-primary-900"
            >
              Esqueceu a senha?
            </Link>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-primary-700 text-base font-bold text-white transition hover:bg-primary-800 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        {/* Discrete admin link at the bottom */}
        <div className="mt-8 border-t pt-6 text-center">
          <p className="mb-3 text-xs font-semibold uppercase text-gray-500">Acesso administrativo</p>
          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 transition hover:border-primary-400 hover:text-primary-700"
          >
            <FaShieldAlt />
            Entrar como Administrador
          </button>
        </div>
      </section>

      {/* Admin login modal */}
      {showAdminModal && (
        <AdminLoginModal
          isOpen={showAdminModal}
          onClose={() => setShowAdminModal(false)}
          login={login}
          loading={loading}
        />
      )}
    </main>
  );
}

function AdminLoginModal({ isOpen, onClose, login, loading }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Informe seu e-mail.');
      return;
    }
    if (!password) {
      setError('Informe sua senha.');
      return;
    }

    const result = await login(email, password, 'admin');
    if (result.success) {
      navigate('/admin', { replace: true });
      onClose();
    } else {
      setError(result.message);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
        <section className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
              <FaShieldAlt />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900">Login de Administrador</h2>
            <p className="mt-2 text-sm text-gray-500">Entre com seu e-mail e senha</p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <label className="relative block">
              <RequiredLabel className="block text-sm font-bold text-gray-700 mb-1">E-mail</RequiredLabel>
              <input
                type="email"
                className="h-12 w-full rounded-xl border border-gray-200 px-4 text-base text-gray-700 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                placeholder="seu.email@ifsc.edu.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label className="relative block">
              <RequiredLabel className="block text-sm font-bold text-gray-700 mb-1">Senha</RequiredLabel>
              <input
                type="password"
                className="h-12 w-full rounded-xl border border-gray-200 px-4 text-base text-gray-700 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                placeholder="Sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            {error && (
              <div className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-primary-700 text-base font-bold text-white transition hover:bg-primary-800 disabled:cursor-wait disabled:opacity-60"
            >
              {loading ? 'Entrando...' : 'Entrar como Admin'}
            </button>
          </form>

          <button
            type="button"
            onClick={onClose}
            className="mt-4 w-full rounded-xl border border-gray-200 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-50"
          >
            Voltar ao login de aluno
          </button>
        </section>
      </div>
    </>
  );
}
