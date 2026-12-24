import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileImage,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const WHATSAPP_NUMBER = '923412170973';

export function RequestBookSection() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bookListText, setBookListText] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setSubmittedNote(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setErrorMsg('Please choose a JPG, PNG, or WebP photo of your book list.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErrorMsg('Photo must be smaller than 5 MB.');
      return;
    }

    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearPhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const buildWhatsAppMessage = () => {
    const lines = [
      'Assalam-o-Alaikum Naimal Book Shop! I would like to request a book quote:',
      name.trim() ? `Name: ${name.trim()}` : '',
      phone.trim() ? `Phone: ${phone.trim()}` : '',
      bookListText.trim() ? `Books / Class / List:\n${bookListText.trim()}` : '',
      photoFile
        ? `(I have a photo of my syllabus/book list ready to attach here: "${photoFile.name}".)`
        : '',
    ].filter(Boolean);
    return lines.join('\n\n');
  };

  const canSendRequest = Boolean(bookListText.trim() || photoFile);
  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage())}`;

  const handleSendClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setErrorMsg(null);
    if (!canSendRequest) {
      e.preventDefault();
      setSubmittedNote(null);
      setErrorMsg('Please enter the book name(s) or upload a photo of your book list.');
      return;
    }
    setSubmittedNote(
      photoFile
        ? 'WhatsApp chat opened! Please tap the paperclip/camera icon in WhatsApp to attach your uploaded list photo.'
        : 'WhatsApp chat opened with your book request ready to send.'
    );
  };

  const canSharePhoto =
    typeof navigator !== 'undefined' &&
    Boolean(photoFile) &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    photoFile !== null &&
    navigator.canShare({ files: [photoFile] });

  const handleSharePhotoDirectly = async () => {
    if (!photoFile) return;
    setErrorMsg(null);
    try {
      await navigator.share({
        title: 'Naimal Book Shop — Book List Request',
        text: buildWhatsAppMessage(),
        files: [photoFile],
      });
      setSubmittedNote('Shared your photo & book list directly!');
    } catch {
      // User cancelled share sheet
    }
  };

  return (
    <section
      id="request-book"
      aria-label="Request a Book with Photo Upload"
      className="py-12 sm:py-16 bg-surface-canvas"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl overflow-hidden bg-surface-elevated border-2 border-royal-700/25 shadow-xl grid grid-cols-1 lg:grid-cols-12">
          {/* Left Callout Panel */}
          <div className="lg:col-span-5 bg-gradient-to-br from-ink-950 via-navy-900 to-royal-700 text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400 text-ink-950 text-[11px] font-extrabold uppercase tracking-wider">
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                Can&apos;t Find a Book?
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                Upload Your Syllabus or Book List Photo
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                Snap a picture of your school book list, university syllabus, or handwritten title
                and send it straight to Naimal Book Shop on WhatsApp for fast PKR pricing and
                availability.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/15">
              {[
                'Fast quote on rare, imported & out-of-stock editions',
                'Complete school class lists prepared for pickup or COD',
                'Direct WhatsApp reply from our North Karachi desk',
              ].map((point) => (
                <div key={point} className="flex items-start gap-2.5 text-xs sm:text-sm text-blue-50">
                  <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{point}</span>
                </div>
              ))}
              <div className="pt-2">
                <p className="text-[11px] font-mono text-gold-400 uppercase tracking-wider">
                  WhatsApp Desk: +92 341 2170973
                </p>
              </div>
            </div>
          </div>

          {/* Right Interactive Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="req-book-name"
                  className="block text-xs font-bold text-ink-950 uppercase tracking-wide mb-1.5"
                >
                  Your Name
                </label>
                <input
                  id="req-book-name"
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ayesha Khan"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-card border border-blue-200 text-sm text-ink-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-royal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="req-book-phone"
                  className="block text-xs font-bold text-ink-950 uppercase tracking-wide mb-1.5"
                >
                  Phone / WhatsApp
                </label>
                <input
                  id="req-book-phone"
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., 03XX-XXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-card border border-blue-200 text-sm text-ink-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-royal-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="req-book-list"
                className="block text-xs font-bold text-ink-950 uppercase tracking-wide mb-1.5"
              >
                Book Title(s), Author, ISBN or Class
              </label>
              <textarea
                id="req-book-list"
                rows={3}
                maxLength={1200}
                value={bookListText}
                onChange={(e) => setBookListText(e.target.value)}
                placeholder="Type the book titles you need (or attach a photo of your syllabus below)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-card border border-blue-200 text-sm text-ink-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-royal-700 resize-y"
              />
            </div>

            {/* Photo Upload Dropzone */}
            <div>
              <span className="block text-xs font-bold text-ink-950 uppercase tracking-wide mb-1.5">
                Photo of Book List / Syllabus (Optional)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handlePhotoChange}
                className="sr-only"
                id="req-book-photo"
              />

              {photoPreviewUrl && photoFile ? (
                <div className="flex items-center gap-4 p-3 rounded-xl bg-surface-card border border-royal-700/40">
                  <img
                    src={photoPreviewUrl}
                    alt="Uploaded book list preview"
                    className="w-20 h-20 object-cover rounded-lg border border-blue-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-ink-950 truncate">{photoFile.name}</p>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {(photoFile.size / 1024).toFixed(0)} KB · Ready to send
                    </p>
                    <label
                      htmlFor="req-book-photo"
                      className="inline-block mt-1.5 text-[11px] font-bold text-royal-700 hover:underline cursor-pointer"
                    >
                      Change photo
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    aria-label="Remove uploaded photo"
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="req-book-photo"
                  className="flex flex-col sm:flex-row items-center justify-center gap-3 px-4 py-5 rounded-xl border-2 border-dashed border-royal-700/35 bg-surface-card hover:bg-surface-soft hover:border-royal-700 transition-colors cursor-pointer text-center sm:text-left"
                >
                  <div className="w-11 h-11 rounded-xl bg-royal-700/10 text-royal-700 flex items-center justify-center shrink-0">
                    <FileImage className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-ink-950">
                      Click to upload or snap a photo of your book list
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      JPG, PNG, or WebP up to 5 MB
                    </p>
                  </div>
                </label>
              )}
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            {submittedNote && (
              <p role="status" className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{submittedNote}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleSendClick}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-royal-700 hover:bg-ink-950 text-white text-sm font-bold shadow-md transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Send Request on WhatsApp</span>
              </a>

              {canSharePhoto && (
                <button
                  type="button"
                  onClick={handleSharePhotoDirectly}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-gold-400 hover:bg-gold-500 text-ink-950 text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>Share Photo + List</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
