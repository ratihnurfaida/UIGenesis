import { FormEvent, useState } from 'react';
import { ArrowUp, Award, CheckCircle2, Globe2, Layers, ShieldCheck, Star } from 'lucide-react';
import { HERO_IMAGE } from '../data/catalog';
import { PageRoute } from '../types/store';
import { PageHeader } from './PageHeader';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const PILLARS = [
  {
    icon: Layers,
    title: 'Small-Batch Materiality',
    desc: 'We partner directly with family-owned linen mills in Belgium and vegetable-tanned tanneries in Tuscany.',
  },
  {
    icon: ShieldCheck,
    title: '2-Year Craftsmanship Guarantee',
    desc: 'Every seam, brass clasp, and automatic watch movement is backed by complimentary studio servicing.',
  },
  {
    icon: Globe2,
    title: 'Low-Impact Logistics',
    desc: 'Plastic-free archival cotton dust bags and carbon-neutral express air couriers across 35+ countries.',
  },
  {
    icon: Award,
    title: 'Designed for Longevity',
    desc: 'Zero seasonal throwaway trends—every silhouette is refined year over year for multi-decade wear.',
  },
];

const ABOUT_TESTIMONIALS = [
  {
    name: 'Leona Mitchell',
    role: 'Operations Lead',
    initials: 'LM',
    quote:
      'Every Velora carryall and tailored jacket in our studio wardrobe has held its crisp drape after months of daily travel.',
    featured: false,
  },
  {
    name: 'Julian Prescott',
    role: 'Creative Director',
    initials: 'JP',
    quote:
      'The attention to brass hardware and natural Belgian linen weave sets Velora apart from ordinary seasonal labels.',
    featured: false,
  },
  {
    name: 'Clara Jennings',
    role: 'Product Architect',
    initials: 'CJ',
    quote:
      'Clean proportions, honest vegetable-tanned leather, and thoughtful courier packaging. My daily desk tray and watch feel built to last.',
    featured: true,
  },
  {
    name: 'Owen Blackwood',
    role: 'Platform Analyst',
    initials: 'OB',
    quote:
      'Sizing guidance was exact, express delivery arrived within two days, and support resolved my exchange question in minutes.',
    featured: false,
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <div className="bg-white">
      <PageHeader title="About" onNavigateHome={() => onNavigate('home')} />

      {/* Brand Heritage & Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center mb-16">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1E40AF]">
              Our Story
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight mt-2 mb-5">
              Quiet Architecture for Everyday Carry &amp; Wardrobe
            </h2>
            <p className="text-base text-[#475569] leading-relaxed mb-4">
              Founded in 2021, Velora began with a straightforward premise: daily objects should feel
              better in year five than on day one. From breathable flax tailoring to solid brass desk
              hardware, we omit ornamental excess in favor of balanced proportions and honest
              materials.
            </p>
            <p className="text-base text-[#475569] leading-relaxed mb-8">
              Each release is produced in numbered studio batches, inspected piece by piece at our
              Jakarta flagship atelier before arriving at your doorstep.
            </p>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E2E8F0]">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#1E40AF] tabular-nums">
                  18+
                </p>
                <p className="text-xs text-[#64748B] mt-1">Partner Workshops</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#1E40AF] tabular-nums">
                  42K+
                </p>
                <p className="text-xs text-[#64748B] mt-1">Pieces Delivered</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#1E40AF] tabular-nums">
                  4.9/5
                </p>
                <p className="text-xs text-[#64748B] mt-1">Client Rating</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E2E8F0] aspect-[4/3] bg-[#F8FAFC]">
            <img
              src={HERO_IMAGE}
              alt="Velora Atelier showcase"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#1E40AF] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] mb-2">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2x2 Client Testimonials Grid matching ShopWise About page */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ABOUT_TESTIMONIALS.map((item) => (
            <article
              key={item.name}
              className={`bg-white rounded-xl p-6 sm:p-7 shadow-xs transition-shadow hover:shadow-sm border ${
                item.featured ? 'border-[#93C5FD]' : 'border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center gap-1 mb-4" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="w-4 h-4 text-amber-500 fill-amber-500" />
                ))}
              </div>

              <p className="text-sm sm:text-base text-[#475569] leading-relaxed mb-6">
                {item.quote}
              </p>

              <div className="pt-4 border-t border-[#F1F5F9] flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#1E40AF] font-display text-sm font-bold flex items-center justify-center shrink-0">
                  {item.initials}
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">{item.name}</h3>
                  <p className="text-xs text-[#64748B]">{item.role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Full-Width Centered Newsletter Band right before Footer */}
      <section className="relative bg-[#F1F5F9]/75 border-t border-[#E2E8F0] py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight mb-2">
            Join Our Newsletter
          </h2>
          <p className="text-sm text-[#64748B] mb-7">
            Subscribe to get special offers, free giveaways, and once-in-a-lifetime deals.
          </p>

          {subscribed ? (
            <div className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-[#DBEAFE] rounded-xl text-sm font-semibold text-[#1E40AF] shadow-xs">
              <CheckCircle2 className="w-5 h-5" />
              <span>Thank you for subscribing! Use code VELORA15 at checkout.</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="max-w-lg mx-auto bg-white border border-[#E2E8F0] rounded-xl p-1.5 shadow-sm flex items-center gap-2 focus-within:border-[#1E40AF]"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                aria-label="Your email address"
                className="flex-1 min-w-0 px-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] bg-transparent focus:outline-none"
              />
              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>

        {/* Scroll-to-Top Button */}
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="hidden sm:flex fixed bottom-5 right-5 w-10 h-10 items-center justify-center rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white shadow-md transition-colors cursor-pointer z-30"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
}
