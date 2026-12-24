import React, { useEffect, useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone, Send, User } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCatalog } from '../contexts/CatalogContext';
import { useFirebase } from '../contexts/FirebaseContext';
import { useInViewport } from '../hooks/useInViewport';
import { VALIDATION_LIMITS } from '../types/books';
import { SocialLinksRow } from './SocialLinksRow';

export function ContactSection() {
  const prefersReducedMotion = useReducedMotion();
  const { socialLinks } = useCatalog();
  const { user, userProfile, signInWithGoogle } = useFirebase();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeContactIdx, setActiveContactIdx] = useState(0);
  const [isContactPaused, setIsContactPaused] = useState(false);
  const { ref: sectionRef, inView } = useInViewport<HTMLElement>('300px');

  useEffect(() => {
    if (!inView || isContactPaused) return;
    const timer = window.setInterval(() => {
      setActiveContactIdx((prev) => (prev + 1) % 5);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [inView, isContactPaused]);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || userProfile?.displayName || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
      setPhone((prev) => prev || userProfile?.phone || '');
    }
  }, [user, userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedId(null);

    const activeUser = user || (await signInWithGoogle());
    if (!activeUser) {
      setErrorMsg('Please sign in with Google to submit and track your inquiry.');
      return;
    }

    const cleanName = name.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);
    const cleanEmail = email.trim().slice(0, VALIDATION_LIMITS.EMAIL_MAX);
    const cleanPhone = phone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX);
    const cleanSubject = subject.trim().slice(0, VALIDATION_LIMITS.SUBJECT_MAX);
    const cleanMessage = message.trim().slice(0, VALIDATION_LIMITS.NOTES_MAX);

    if (cleanName.length < VALIDATION_LIMITS.NAME_MIN) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (cleanSubject.length < VALIDATION_LIMITS.SUBJECT_MIN) {
      setErrorMsg('Please provide a brief inquiry subject.');
      return;
    }
    if (cleanMessage.length < VALIDATION_LIMITS.NOTES_MIN) {
      setErrorMsg('Please include details of your book inquiry or requirement.');
      return;
    }

    setSubmitting(true);
    const inquiryId = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `contactInquiries/${inquiryId}`;

    const [fsMod, fbMod] = await Promise.all([
      import('firebase/firestore'),
      import('../lib/firebase'),
    ]);

    try {
      const payload: Record<string, unknown> = {
        inquiryId,
        userId: activeUser.uid,
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
        status: 'new',
        createdAt: fsMod.serverTimestamp(),
      };
      if (cleanPhone) {
        payload.phone = cleanPhone;
      }
      await fsMod.setDoc(fsMod.doc(fbMod.db, 'contactInquiries', inquiryId), payload);
      setSubmittedId(inquiryId);
      setSubject('');
      setMessage('');
    } catch (err) {
      try {
        fbMod.handleFirestoreError(err, fbMod.OperationType.CREATE, path);
      } catch (formatted) {
        setErrorMsg(
          formatted instanceof Error
            ? 'Unable to save inquiry. Please verify your signed-in session and try again.'
            : 'Submission failed.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section ref={sectionRef} id="contact" className="cv-auto bg-surface-soft border-b border-blue-200/80 py-16 lg:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Left Business Details */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-royal-700 mb-2">
                Direct Institutional &amp; Retail Desk
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-navy-900 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Contact Naimal Book Shop
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Reach our team for title availability checks, special international book sourcing,
                school curriculum lists, or library tender inquiries.
              </p>
            </div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setIsContactPaused(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setIsContactPaused(false);
              }}
              className="bg-surface-elevated border border-blue-200/80 rounded-xl p-5 space-y-3 card-3d-surface"
            >
              {[
                {
                  icon: User,
                  label: 'Proprietor',
                  content: (
                    <p className="text-sm font-semibold text-navy-900">
                      Mr. Waqas Ali
                    </p>
                  ),
                },
                {
                  icon: Mail,
                  label: 'Email',
                  content: (
                    <a
                      href="mailto:naimalenterprices2026@gmail.com"
                      className="text-sm font-semibold text-navy-900 hover:text-royal-700 break-all"
                    >
                      naimalenterprices2026@gmail.com
                    </a>
                  ),
                },
                {
                  icon: Phone,
                  label: 'Contact Number',
                  content: (
                    <a
                      href="tel:+923412170973"
                      className="font-mono tabular-nums text-sm font-semibold text-navy-900 hover:text-royal-700"
                    >
                      +92 341 2170973
                    </a>
                  ),
                },
                {
                  icon: MessageCircle,
                  label: 'WhatsApp Procurement Desk',
                  content: (
                    <a
                      href="https://wa.me/923412170973"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-700 hover:text-navy-900"
                    >
                      <span>Chat on WhatsApp (+92 341 2170973)</span>
                    </a>
                  ),
                },
                {
                  icon: MapPin,
                  label: 'Shop Location',
                  content: (
                    <>
                      <p className="text-sm font-semibold text-navy-900">
                        North Karachi, Sector 5A/3
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Monday – Saturday · 9:00 AM – 7:00 PM PKT · Nationwide &amp; International
                        Delivery
                      </p>
                    </>
                  ),
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeContactIdx;
                return (
                  <motion.div
                    key={item.label}
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            x: isActive ? 4 : 0,
                            scale: isActive ? 1.01 : 1,
                          }
                    }
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className={`flex items-start gap-3.5 rounded-lg p-2.5 border transition-colors ${
                      isActive
                        ? 'bg-surface-soft border-royal-700/50'
                        : 'border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 shrink-0 mt-0.5 transition-colors ${
                        isActive ? 'text-royal-700' : 'text-ink-950'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-500">{item.label}</p>
                      {item.content}
                    </div>
                  </motion.div>
                );
              })}
              <div className="pt-3 border-t border-blue-100 space-y-2">
                <p className="text-xs font-semibold text-slate-500">Connect on Social Media</p>
                <SocialLinksRow items={socialLinks.items} variant="light" showLabels />
              </div>
            </motion.div>
          </div>

          {/* Right Contact Form */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <form
              onSubmit={handleSubmit}
              className="bg-surface-elevated border border-blue-200/80 rounded-xl p-6 sm:p-8 space-y-5 card-3d-surface"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <h3 className="font-display text-xl font-semibold text-navy-900">
                  Send a Message or Title Inquiry
                </h3>
                {!user && (
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="text-xs font-semibold text-royal-700 hover:text-navy-900 underline-offset-4 hover:underline cursor-pointer"
                  >
                    Sign in with Google to track responses
                  </button>
                )}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-3"
                >
                  {errorMsg}
                </div>
              )}

              {submittedId && (
                <div
                  role="status"
                  className="bg-blue-50 border border-blue-200 text-navy-900 text-sm rounded-lg px-4 py-3"
                >
                  Inquiry <span className="font-mono font-semibold">{submittedId}</span> received.
                  You can track its status inside your Account Portal.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name or representative"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={VALIDATION_LIMITS.EMAIL_MAX}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Phone / WhatsApp (Optional)
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    maxLength={VALIDATION_LIMITS.PHONE_MAX}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.SUBJECT_MAX}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Special ISBN Procurement / Library Order"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Book List or Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  maxLength={VALIDATION_LIMITS.NOTES_MAX}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share book titles, ISBNs, syllabus grade, or quantity requirements..."
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-500">
                  {user
                    ? `Signed in as ${user.email}`
                    : 'Google Sign-In is used to verify and store your inquiry securely.'}
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-ink-950 hover:bg-royal-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4 text-gold-400" aria-hidden="true" />
                  <span>{submitting ? 'Sending...' : user ? 'Send Inquiry' : 'Sign In & Send'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
