import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { ALL_CATEGORIES } from '../data/catalog';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { InstitutionType, VALIDATION_LIMITS } from '../types/books';

interface BulkQuoteModalProps {
  open: boolean;
  onClose: () => void;
}

export function BulkQuoteModal({ open, onClose }: BulkQuoteModalProps) {
  const { user, userProfile, signInWithGoogle } = useFirebase();
  const [institutionName, setInstitutionName] = useState('');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('university');
  const [contactPerson, setContactPerson] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'University and Academic Books',
  ]);
  const [estimatedCopies, setEstimatedCopies] = useState<number>(100);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedQuoteId, setSubmittedQuoteId] = useState<string | null>(null);
  const [submittedQuoteSummary, setSubmittedQuoteSummary] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setContactPerson((prev) => prev || userProfile?.displayName || user.displayName || '');
      setContactEmail((prev) => prev || user.email || '');
      setContactPhone((prev) => prev || userProfile?.phone || '');
      setInstitutionName((prev) => prev || userProfile?.institutionName || '');
    }
  }, [user, userProfile]);

  if (!open) return null;

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      if (prev.length >= VALIDATION_LIMITS.MAX_QUOTE_CATEGORIES) return prev;
      return [...prev, cat];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const activeUser = user || (await signInWithGoogle());
    if (!activeUser) {
      setErrorMsg('Please sign in with Google to submit and track your bulk quotation.');
      return;
    }

    const cleanInst = institutionName.trim().slice(0, VALIDATION_LIMITS.INSTITUTION_MAX);
    const cleanPerson = contactPerson.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);
    const cleanEmail = contactEmail.trim().slice(0, VALIDATION_LIMITS.EMAIL_MAX);
    const cleanPhone = contactPhone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX);
    const cleanNotes = notes.trim().slice(0, VALIDATION_LIMITS.NOTES_MAX);

    if (cleanInst.length < 2) {
      setErrorMsg('Please enter your school, university, library, or company name.');
      return;
    }
    if (cleanNotes.length < VALIDATION_LIMITS.NOTES_MIN) {
      setErrorMsg('Please list the book titles, subjects, or syllabus details.');
      return;
    }

    setSubmitting(true);
    const quoteId = `qte_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `bulkQuotes/${quoteId}`;

    try {
      await setDoc(doc(db, 'bulkQuotes', quoteId), {
        quoteId,
        userId: activeUser.uid,
        institutionName: cleanInst,
        institutionType,
        contactPerson: cleanPerson,
        contactEmail: cleanEmail,
        contactPhone: cleanPhone,
        categories: selectedCategories.slice(0, VALIDATION_LIMITS.MAX_QUOTE_CATEGORIES),
        estimatedCopies: Math.max(
          VALIDATION_LIMITS.MIN_BULK_COPIES,
          Math.min(VALIDATION_LIMITS.MAX_BULK_COPIES, Number(estimatedCopies) || 25)
        ),
        notes: cleanNotes,
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const safeCopies = Math.max(
        VALIDATION_LIMITS.MIN_BULK_COPIES,
        Math.min(VALIDATION_LIMITS.MAX_BULK_COPIES, Number(estimatedCopies) || 25)
      );
      setSubmittedQuoteSummary(
        [
          `*Bulk Quotation Request — Naimal Book Shop*`,
          `Quote ID: ${quoteId}`,
          `Institution: ${cleanInst} (${institutionType})`,
          `Contact: ${cleanPerson} (${cleanPhone})`,
          `Copies: ${safeCopies}`,
          `Categories: ${selectedCategories.join(', ')}`,
          `Notes: ${cleanNotes}`,
        ].join('\n')
      );
      setSubmittedQuoteId(quoteId);
      setNotes('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setErrorMsg('Could not submit bulk quotation. Please verify your signed-in session.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-quote-title"
    >
      <div className="relative w-full max-w-2xl bg-surface-elevated rounded-2xl border border-blue-200/80 card-3d-surface-active max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-ink-950 text-white">
          <div>
            <p className="text-xs font-semibold text-gold-400">Institutional Procurement Desk</p>
            <h2 id="bulk-quote-title" className="font-display text-2xl font-bold mt-0.5">
              Request Bulk Quotation
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmittedQuoteId(null);
              onClose();
            }}
            aria-label="Close bulk quotation form"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {submittedQuoteId ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-royal-700">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h3 className="font-display text-xl font-bold text-navy-900">
                  Bulk Quotation Request Submitted
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your institutional quotation reference is{' '}
                <span className="font-mono font-semibold text-navy-900">{submittedQuoteId}</span>.
                Our institutional coordinator will issue a proforma price schedule within 24 hours.
              </p>
              {submittedQuoteSummary && (
                <a
                  href={`https://wa.me/923412170973?text=${encodeURIComponent(submittedQuoteSummary)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-ink-950 bg-gold-400 hover:bg-gold-500 rounded-lg transition-colors mr-3"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Send Quote Copy on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubmittedQuoteId(null);
                  setSubmittedQuoteSummary('');
                  onClose();
                }}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {errorMsg && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-3"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="quote-institution"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Organization / Institution Name
                  </label>
                  <input
                    id="quote-institution"
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.INSTITUTION_MAX}
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder="e.g., Beaconhouse School System"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-type"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Institution Type
                  </label>
                  <select
                    id="quote-type"
                    value={institutionType}
                    onChange={(e) => setInstitutionType(e.target.value as InstitutionType)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  >
                    <option value="school">School</option>
                    <option value="college">College</option>
                    <option value="university">University</option>
                    <option value="library">Library</option>
                    <option value="corporate">Corporate Organization</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="quote-person"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Contact Person
                  </label>
                  <input
                    id="quote-person"
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.NAME_MAX}
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="quote-email"
                    type="email"
                    required
                    maxLength={VALIDATION_LIMITS.EMAIL_MAX}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Phone / WhatsApp
                  </label>
                  <input
                    id="quote-phone"
                    type="tel"
                    required
                    maxLength={VALIDATION_LIMITS.PHONE_MAX}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Required Book Categories (Select 1–10)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_CATEGORIES.map((category) => {
                    const active = selectedCategories.includes(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => toggleCategory(category)}
                        className={`text-left px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-royal-700'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="quote-copies"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Estimated Total Copies (Minimum 5)
                </label>
                <input
                  id="quote-copies"
                  type="number"
                  min={VALIDATION_LIMITS.MIN_BULK_COPIES}
                  max={VALIDATION_LIMITS.MAX_BULK_COPIES}
                  required
                  value={estimatedCopies}
                  onChange={(e) => setEstimatedCopies(Number(e.target.value))}
                  className="w-full sm:w-48 min-h-[42px] px-3.5 py-2 font-mono tabular-nums text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                />
              </div>

              <div>
                <label
                  htmlFor="quote-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Book List, ISBNs &amp; Delivery Timeline
                </label>
                <textarea
                  id="quote-notes"
                  rows={4}
                  required
                  maxLength={VALIDATION_LIMITS.NOTES_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="List required titles, editions, ISBNs, or target semester start date..."
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200">
                <p className="text-xs text-slate-500">
                  {user
                    ? `Submitting as ${user.email}`
                    : 'Google Sign-In secures and links this quotation to your account.'}
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 min-h-[44px] text-sm font-semibold text-navy-950 bg-gold-400 hover:bg-gold-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Submitting...'
                    : user
                      ? 'Submit Quotation Request'
                      : 'Sign In & Submit Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
