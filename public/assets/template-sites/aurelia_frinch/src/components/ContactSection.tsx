import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export const ContactSection: React.FC = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError('Please fill in First name, Last name, and Email.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitted(true);
    setFirstName('');
    setLastName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <section
      id="contact"
      className="flex-1 bg-[#56532A] text-[#FCF9CE] pt-11 pb-16 sm:pt-14 sm:pb-20"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-10 sm:gap-8 lg:gap-12 items-start">
          {/* Left Column: Connect with Me, Display Headline, Address, Telephone, Email */}
          <div className="sm:col-span-6 flex flex-col justify-between min-w-0">
            <div className="mb-12 sm:mb-20 lg:mb-24">
              <p className="font-serif text-[18px] sm:text-[19px] lg:text-[21px] font-normal tracking-[-0.02em] text-[#FCF9CE] mb-4 sm:mb-5">
                Connect with Me
              </p>
              <h1
                className="font-serif font-normal text-[#FCF9CE] leading-[1.06] tracking-[-0.03em] max-w-[20ch]"
                style={{
                  fontSize: 'clamp(1.75rem, 3.6vw, 3.65rem)',
                }}
              >
                I always love to hear from fellow readers and dreamers
              </h1>
            </div>

            <div className="space-y-6 sm:space-y-7 font-serif">
              <div>
                <h2 className="text-[22px] sm:text-[24px] lg:text-[27px] font-normal tracking-[-0.02em] text-[#FCF9CE] mb-1">
                  Address
                </h2>
                <p className="text-[15px] sm:text-[16px] lg:text-[17px] leading-[1.4] tracking-[-0.01em] text-[#FCF9CE]/95">
                  500 Terry Francine St
                  <br />
                  San Francisco, CA 94158
                </p>
              </div>

              <div>
                <h2 className="text-[22px] sm:text-[24px] lg:text-[27px] font-normal tracking-[-0.02em] text-[#FCF9CE] mb-1">
                  Telephone
                </h2>
                <a
                  href="tel:1234567890"
                  className="text-[15px] sm:text-[16px] lg:text-[17px] tracking-[-0.01em] text-[#FCF9CE]/95 hover:text-[#FCF9CE] transition-colors"
                >
                  123-456-7890
                </a>
              </div>

              <div>
                <h2 className="text-[22px] sm:text-[24px] lg:text-[27px] font-normal tracking-[-0.02em] text-[#FCF9CE] mb-1">
                  Email
                </h2>
                <a
                  href="mailto:info@mysite.com"
                  className="text-[15px] sm:text-[16px] lg:text-[17px] tracking-[-0.01em] text-[#FCF9CE]/95 hover:text-[#FCF9CE] transition-colors"
                >
                  info@mysite.com
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Send a Message Form */}
          <div className="sm:col-span-6 sm:pt-10 lg:pt-14 min-w-0">
            <h2 className="font-serif text-[21px] sm:text-[23px] lg:text-[25px] font-normal tracking-[-0.02em] text-[#FCF9CE] mb-6">
              Send a Message
            </h2>

            {submitted ? (
              <div className="py-12 px-6 border border-[#FCF9CE]/30 rounded-2xl text-center space-y-4">
                <CheckCircle2
                  className="w-10 h-10 text-[#FCF9CE] mx-auto"
                  strokeWidth={1.5}
                />
                <h3 className="font-serif text-3xl text-[#FCF9CE]">
                  Thank you for your message
                </h3>
                <p className="font-serif text-lg text-[#FCF9CE]/85 max-w-md mx-auto">
                  Your note has been sent. I look forward to reading it and
                  getting back to you soon.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 px-8 py-2.5 rounded-full bg-[#FCF9CE] text-[#181612] font-serif text-base hover:bg-[#F3EEBE] transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-6">
                  <div>
                    <label
                      htmlFor="contact-first-name"
                      className="block font-serif text-[15px] tracking-[-0.01em] text-[#FCF9CE] mb-1.5"
                    >
                      First name *
                    </label>
                    <input
                      id="contact-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/45 text-[#FCF9CE] font-serif text-[16px] placeholder:text-[#FCF9CE]/40 focus:outline-none focus:border-[#FCF9CE]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-last-name"
                      className="block font-serif text-[15px] tracking-[-0.01em] text-[#FCF9CE] mb-1.5"
                    >
                      Last name *
                    </label>
                    <input
                      id="contact-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/45 text-[#FCF9CE] font-serif text-[16px] placeholder:text-[#FCF9CE]/40 focus:outline-none focus:border-[#FCF9CE]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-serif text-[15px] tracking-[-0.01em] text-[#FCF9CE] mb-1.5"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/45 text-[#FCF9CE] font-serif text-[16px] placeholder:text-[#FCF9CE]/40 focus:outline-none focus:border-[#FCF9CE]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block font-serif text-[15px] tracking-[-0.01em] text-[#FCF9CE] mb-1.5"
                    >
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/45 text-[#FCF9CE] font-serif text-[16px] placeholder:text-[#FCF9CE]/40 focus:outline-none focus:border-[#FCF9CE]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block font-serif text-[15px] tracking-[-0.01em] text-[#FCF9CE] mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full py-2 bg-transparent border-b border-[#FCF9CE]/45 text-[#FCF9CE] font-serif text-[16px] placeholder:text-[#FCF9CE]/40 resize-none focus:outline-none focus:border-[#FCF9CE]"
                  />
                </div>

                {error && (
                  <p role="alert" className="font-serif text-base text-[#FDE68A]">
                    {error}
                  </p>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-6 min-h-[44px] rounded-full bg-[#FCF9CE] text-[#181612] font-serif text-[16px] font-normal hover:bg-[#F3EEBE] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#56532A]"
                  >
                    Submit
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
