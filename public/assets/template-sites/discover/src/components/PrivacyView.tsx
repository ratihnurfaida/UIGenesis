import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const PrivacyView: React.FC = () => {
  return (
    <div className="bg-[#f4f7fb] py-16">
      <div className="mx-auto max-w-[880px] px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 md:p-12 shadow-2xs">
          <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef3fb] text-[#0A58CA]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#141f2e] md:text-4xl">
            Kebijakan Privasi & Keamanan
          </h1>
          <p className="mt-3 text-sm text-[#6c757d]">
            Berlaku untuk seluruh layanan website dan kursus.
          </p>

          <div className="mt-10 space-y-8 text-sm leading-relaxed text-[#495057]">
            <section className="space-y-2 border-b border-slate-100 pb-6">
              <h2 className="font-display text-lg font-semibold text-[#141f2e]">
                1. Pengumpulan Informasi
              </h2>
              <p>
                Kami hanya mengumpulkan informasi yang Anda berikan secara sukarela
                melalui formulir kontak atau pendaftaran akun, seperti nama, alamat
                email, nomor telepon, dan nama perusahaan untuk keperluan layanan.
              </p>
            </section>

            <section className="space-y-2 border-b border-slate-100 pb-6">
              <h2 className="font-display text-lg font-semibold text-[#141f2e]">
                2. Keamanan Data
              </h2>
              <p>
                Data Anda dilindungi oleh enkripsi dan protokol keamanan tingkat lanjut,
                sehingga informasi pribadi serta progres pembelajaran Anda tetap terjaga
                kerahasiaannya.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-[#141f2e]">
                3. Penggunaan Layanan Pihak Ketiga
              </h2>
              <p>
                Walau website ini dapat terhubung dengan layanan mitra terpercaya, kami
                memastikan seluruh kolaborasi mengikuti standar privasi dan kepatuhan
                yang ketat.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
