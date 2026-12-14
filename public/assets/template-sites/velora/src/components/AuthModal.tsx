import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';

interface AuthModalProps {
  mode: 'login' | 'register' | null;
  onClose: () => void;
  onSuccess: (name: string, email: string) => void;
}

export function AuthModal({ mode, onClose, onSuccess }: AuthModalProps) {
  const [activeMode, setActiveMode] = useState<'login' | 'register'>(mode ?? 'login');
  const [name, setName] = useState('Elena Mitchell');
  const [email, setEmail] = useState('elena.mitchell@example.com');
  const [password, setPassword] = useState('••••••••');

  if (!mode) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSuccess(name.trim() || 'Elena Mitchell', email.trim() || 'elena.mitchell@example.com');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              {activeMode === 'login' ? 'Welcome Back to Velora' : 'Create Velora Account'}
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Access order tracking, saved favorites, and fast checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg mb-5">
          <button
            type="button"
            onClick={() => setActiveMode('login')}
            className={`py-2 text-xs font-semibold rounded-md cursor-pointer ${
              activeMode === 'login' ? 'bg-[#1E40AF] text-white' : 'text-[#64748B]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('register')}
            className={`py-2 text-xs font-semibold rounded-md cursor-pointer ${
              activeMode === 'register' ? 'bg-[#1E40AF] text-white' : 'text-[#64748B]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeMode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
          >
            {activeMode === 'login' ? 'Sign In & View Account' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
