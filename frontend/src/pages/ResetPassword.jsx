import { useContext, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FaArrowLeft, FaLock } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import RequiredLabel from '../components/UI/RequiredLabel';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { resetPassword } = useContext(AuthContext);
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não conferem.');
      return;
    }

    const result = await resetPassword(token, password);
    if (!result.success) {
      setError(result.message);
      return;
    }

    setSuccess(result.message);
    setTimeout(() => navigate('/login', { replace: true }), 1500);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-primary-800 px-4 py-8">
      <section className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl sm:p-8">
        <Link
          to="/login"
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-primary-700 transition hover:text-primary-900"
        >
          <FaArrowLeft size={12} />
          Voltar ao login
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-gray-900">Redefinir senha</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Escolha uma nova senha para acessar sua conta.
          </p>
        </div>

        {!token ? (
          <div className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-600">
            Link inválido. Solicite uma nova recuperação de senha.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <RequiredLabel className="mb-1 block text-xs font-bold uppercase text-gray-600">Nova senha</RequiredLabel>
              <div className="relative">
                <FaLock className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-primary-700" />
                <input
                  type="password"
                  className="h-14 w-full rounded-xl border-0 bg-gray-100 pl-12 pr-4 text-base text-gray-700 outline-none ring-2 ring-transparent transition placeholder:text-gray-500 focus:bg-white focus:ring-primary-200"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </label>

            <label className="block">
              <RequiredLabel className="mb-1 block text-xs font-bold uppercase text-gray-600">Confirmar nova senha</RequiredLabel>
              <div className="relative">
                <FaLock className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-primary-700" />
                <input
                  type="password"
                  className="h-14 w-full rounded-xl border-0 bg-gray-100 pl-12 pr-4 text-base text-gray-700 outline-none ring-2 ring-transparent transition placeholder:text-gray-500 focus:bg-white focus:ring-primary-200"
                  placeholder="Repita a nova senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </label>

            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-600">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">
                {success}
              </div>
            )}

            <button
              type="submit"
              className="h-12 w-full rounded-xl bg-primary-700 text-base font-bold text-white transition hover:bg-primary-800"
            >
              Redefinir senha
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
