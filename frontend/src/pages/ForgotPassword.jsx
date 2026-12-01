import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaArrowLeft } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import RequiredLabel from '../components/UI/RequiredLabel';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle');
  const { requestPasswordReset } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setStatus('loading');

    const result = await requestPasswordReset(email);
    setStatus(result.success ? 'success' : 'error');
    setMessage(result.message);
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
          <h1 className="text-2xl font-extrabold text-gray-900">Recuperar senha</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Informe seu e-mail para receber as instruções de acesso.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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

          {message && (
            <div
              role={status === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`rounded-xl border p-4 text-sm font-semibold leading-6 ${
                status === 'success'
                  ? 'border-orange-200 bg-orange-50 text-orange-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {status === 'success' && (
                <p className="mb-1 font-extrabold text-orange-900">E-mail de redefinição enviado</p>
              )}
              <p>{message}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={status === 'loading' || status === 'success'}
            className="h-12 w-full rounded-xl bg-primary-700 text-base font-bold text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-75"
          >
            {status === 'loading'
              ? 'Enviando...'
              : status === 'success'
                ? 'E-mail de redefinição enviado'
                : 'Enviar instruções'}
          </button>
        </form>
      </section>
    </main>
  );
}
