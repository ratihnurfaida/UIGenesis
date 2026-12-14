import { FormEvent, useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PageRoute } from '../types/store';
import { PageHeader } from './PageHeader';

interface ContactPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function ContactPage({ onNavigate }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="bg-white min-h-[70vh]">
      <PageHeader title="Contact" onNavigateHome={() => onNavigate('home')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Store Info Cards */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#1E40AF]">
                Support Center &amp; Flagship
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2 mb-3">
                Get in Touch with Velora
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Questions regarding garment sizing, bespoke leather care, or tracking an active
                order? Our client care team responds within two business hours.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3.5 p-4 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
                <MapPin className="w-5 h-5 text-[#1E40AF] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">Flagship Studio</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Jl. Kemang Raya No. 88, South Jakarta 12730
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
                <Phone className="w-5 h-5 text-[#1E40AF] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">Concierge Line</h3>
                  <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">+62 21 5550 8412</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
                <Mail className="w-5 h-5 text-[#1E40AF] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">Email Support</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">concierge@velora-atelier.com</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
                <Clock className="w-5 h-5 text-[#1E40AF] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">Atelier Hours</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">Mon – Sun, 09:00 – 20:00 WIB</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Inquiry Form */}
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
            {sent ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#1E40AF] flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#0F172A] mb-2">
                  Inquiry Received
                </h3>
                <p className="text-sm text-[#64748B] mb-6 max-w-sm">
                  Thank you for contacting Velora. Our studio specialist will reply to your email
                  shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] rounded-lg cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-display text-lg font-bold text-[#0F172A] mb-2">
                  Send Us a Message
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nadia Kusuma"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                      Your Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nadia@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Order inquiry, sizing, or store visit"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our atelier assist you?"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
