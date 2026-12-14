import React, { useState } from 'react';
import { X } from 'lucide-react';
import { YourLogoMark } from './Navbar';

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (name: string) => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Kata sandi minimal 4 karakter.');
      return;
    }
    setError('');
    const displayName = name.trim() || email.trim().split('@')[0] || 'Nama Anda';
    onSuccess(displayName);
    setName('');
    setEmail('');
    setPassword('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141f2e]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl">
        <div className="flex items-center justify-between">
          <div id="signin-title">
            <YourLogoMark />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6c757d] hover:bg-[#f0f2f5] hover:text-[#141f2e]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="signin-name"
              className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
            >
              Nama Lengkap
            </label>
            <input
              id="signin-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Anda"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0A58CA] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signin-email"
              className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
            >
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@perusahaan.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0A58CA] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="mb-1.5 block text-xs font-semibold text-[#141f2e]"
            >
              Kata Sandi
            </label>
            <input
              id="signin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0A58CA] focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-[#0A58CA] py-2.5 text-sm font-semibold text-white hover:bg-[#094db2] transition-colors"
          >
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
};
