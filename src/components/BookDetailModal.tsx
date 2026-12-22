import React, { useState } from 'react';
import { Heart, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { BookItem } from '../types/books';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: BookItem | null;
  isWishlisted: boolean;
  onToggleWishlist: (bookId: string) => void;
  onClose: () => void;
  onAddToCart: (book: BookItem, quantity: number) => void;
  onRequestBulk: () => void;
}

export function BookDetailModal({
  book,
  isWishlisted,
  onToggleWishlist,
  onClose,
  onAddToCart,
  onRequestBulk,
}: BookDetailModalProps) {
  const [quantity, setQuantity] = useState(1);

  if (!book) return null;

  const handleAdd = () => {
    onAddToCart(book, quantity);
    setQuantity(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-surface-elevated rounded-2xl border border-blue-200/80 card-3d-surface-active overflow-hidden max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close book details"
          className="absolute top-4 right-4 z-10 w-10 h-10 inline-flex items-center justify-center rounded-lg bg-surface-soft text-ink-950 hover:bg-blue-200/70 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8">
          {/* Left Cover Gallery */}
          <div className="md:col-span-5 bg-surface-soft rounded-xl p-6 flex items-center justify-center">
            <div className="w-48 sm:w-56">
              <BookCover book={book} active3D />
            </div>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-5">
            <div>
              <p className="text-xs font-semibold text-royal-700">
                {book.category} · {book.availability}
              </p>

              <h2
                id="book-modal-title"
                className="mt-2 font-display text-2xl font-bold text-ink-950 leading-snug pr-8"
              >
                {book.title}
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-700">by {book.author}</p>

              <p className="mt-4 text-sm text-slate-600 leading-relaxed">{book.synopsis}</p>

              <dl className="mt-5 grid grid-cols-2 gap-3 bg-surface-soft border border-blue-200/80 rounded-xl p-4 text-xs">
                <div>
                  <dt className="text-slate-500">Publisher</dt>
                  <dd className="font-semibold text-ink-950 mt-0.5">{book.publisher}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">ISBN-13</dt>
                  <dd className="font-mono font-semibold text-ink-950 mt-0.5">{book.isbn}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Edition &amp; Binding</dt>
                  <dd className="font-semibold text-ink-950 mt-0.5">
                    {book.edition} · {book.binding}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Length</dt>
                  <dd className="font-mono tabular-nums font-semibold text-ink-950 mt-0.5">
                    {book.pages} pages
                  </dd>
                </div>
              </dl>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-slate-500 block">Storefront Price</span>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono tabular-nums text-2xl font-bold text-ink-950">
                      Rs. {book.pricePkr.toLocaleString()}
                    </span>
                    {book.originalPricePkr && (
                      <span className="font-mono tabular-nums text-sm text-slate-400 line-through">
                        Rs. {book.originalPricePkr.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-10 inline-flex items-center justify-center text-ink-950 hover:bg-slate-200 rounded-l-lg cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono tabular-nums text-sm font-semibold text-ink-950">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(200, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-10 inline-flex items-center justify-center text-ink-950 hover:bg-slate-200 rounded-r-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-semibold text-white bg-royal-700 hover:bg-ink-950 rounded-lg transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-gold-400" aria-hidden="true" />
                  <span>Add to Bag · Rs. {(book.pricePkr * quantity).toLocaleString()}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(book.id)}
                  aria-label="Toggle wishlist"
                  className="px-3.5 py-3 min-h-[44px] rounded-lg border border-slate-200 text-ink-950 hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isWishlisted ? 'fill-royal-700 text-royal-700' : 'text-ink-950'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestBulk();
                  }}
                  className="px-4 py-3 min-h-[44px] text-xs font-bold text-ink-950 bg-gold-400 hover:bg-gold-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Bulk Quote (25+)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
