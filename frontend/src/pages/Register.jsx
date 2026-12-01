import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCheckCircle, FaEnvelope, FaIdCard, FaLock, FaUser } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import RequiredLabel from '../components/UI/RequiredLabel';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    matricula: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const { registerStudent, loading } = useContext(AuthContext);
  const navigate = useNavigate();

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validations
    if (form.name.trim().length < 3) {
      setError('Informe seu nome completo (mínimo 3 caracteres).');
      return;
    }

    if (!validateEmail(form.email)) {
      setError('Informe um e-mail válido.');
      return;
    }

    if (!form.matricula.trim()) {
      setError('Informe sua matrícula.');
      return;
    }

    if (form.password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('As senhas não conferem.');
      return;
    }

    const result = await registerStudent({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      matricula: form.matricula.trim(),
      password: form.password,
    });

    if (result.success) {
      // O cadastro ja autentica o aluno, mas a navegacao fica sob controle dele.
      setRegistrationComplete(true);
    } else {
      setError(result.message);
    }
  };

  if (registrationComplete) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#FF8759,#D6420F_52%,#A8330C)] px-4 py-8">
        <section className="w-full max-w-md rounded-[28px] bg-white p-7 text-center shadow-2xl sm:p-9">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <FaCheckCircle className="text-4xl" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-gray-900">Cadastro concluído!</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            Sua conta foi criada com sucesso e você já está conectado à Cantina do Neném.
          </p>
          <div className="mt-5 rounded-2xl bg-primary-50 p-4 text-left">
            <p className="font-extrabold text-primary-900">Próximo passo</p>
            <p className="mt-1 text-sm leading-6 text-gray-700">
              Acesse o cardápio, escolha os produtos e, no carrinho, selecione a data e o horário de retirada.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="mt-6 h-12 w-full rounded-xl bg-primary-700 text-base font-bold text-white transition hover:bg-primary-800"
          >
            Acessar o cardápio
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#FF8759,#D6420F_52%,#A8330C)] px-4 py-8">
      <section className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl sm:p-8">
        <Link
          to="/login"
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-primary-700 transition hover:text-primary-900"
        >
          <FaArrowLeft size={12} />
          Voltar ao login
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-gray-900">Criar conta de aluno</h1>
          <p className="mt-2 text-sm text-gray-500">
            Preencha os dados abaixo para se registrar na Cantina do Neném.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="relative block">
            <RequiredLabel className="block text-xs font-bold uppercase text-gray-600 mb-1">Nome completo</RequiredLabel>
            <div className="relative">
              <FaUser className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary-700" />
              <input
                type="text"
                className="h-12 w-full rounded-xl border border-gray-200 pl-11 pr-4 text-base text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                placeholder="Ex: Maria Silva"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                required
              />
            </div>
          </label>

          <label className="relative block">
            <RequiredLabel className="block text-xs font-bold uppercase text-gray-600 mb-1">E-mail</RequiredLabel>
            <div className="relative">
              <FaEnvelope className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary-700" />
              <input
                type="email"
                className="h-12 w-full rounded-xl border border-gray-200 pl-11 pr-4 text-base text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                placeholder="seu@email.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </label>

          <label className="relative block">
            <RequiredLabel className="block text-xs font-bold uppercase text-gray-600 mb-1">Matrícula</RequiredLabel>
            <div className="relative">
              <FaIdCard className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary-700" />
              <input
                type="text"
                className="h-12 w-full rounded-xl border border-gray-200 pl-11 pr-4 text-base text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                placeholder="Ex: 20231234567"
                value={form.matricula}
                onChange={(e) => updateField('matricula', e.target.value)}
                required
              />
            </div>
          </label>

          <label className="relative block">
            <RequiredLabel className="block text-xs font-bold uppercase text-gray-600 mb-1">Senha</RequiredLabel>
            <div className="relative">
              <FaLock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary-700" />
              <input
                type="password"
                className="h-12 w-full rounded-xl border border-gray-200 pl-11 pr-4 text-base text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                placeholder="Mínimo 6 caracteres"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
          </label>

          <label className="relative block">
            <RequiredLabel className="block text-xs font-bold uppercase text-gray-600 mb-1">Confirmar senha</RequiredLabel>
            <div className="relative">
              <FaLock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary-700" />
              <input
                type="password"
                className="h-12 w-full rounded-xl border border-gray-200 pl-11 pr-4 text-base text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                placeholder="Repita sua senha"
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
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
            {loading ? 'Criando conta...' : 'Criar minha conta'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Já tem uma conta?{' '}
          <Link to="/login" className="font-bold text-primary-700 transition hover:text-primary-900">
            Faça login aqui
          </Link>
        </p>
      </section>
    </main>
  );
}
