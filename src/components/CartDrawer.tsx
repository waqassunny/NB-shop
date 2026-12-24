import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { CartItem, PaymentMethod, VALIDATION_LIMITS } from '../types/books';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (bookId: string, delta: number) => void;
  onRemoveItem: (bookId: string) => void;
  onClearCart: () => void;
}

const FREE_DELIVERY_THRESHOLD = 10000;

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const { user, userProfile, signInWithGoogle } = useFirebase();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_delivery');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [confirmedTotal, setConfirmedTotal] = useState<number>(0);
  const [confirmedSummaryText, setConfirmedSummaryText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || userProfile?.displayName || user.displayName || '');
      setCustomerPhone((prev) => prev || userProfile?.phone || '');
      setOrganizationName((prev) => prev || userProfile?.institutionName || '');
    }
  }, [user, userProfile]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.book.pricePkr * item.quantity, 0);
  const shippingFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 400;
  const totalAmount = subtotal + shippingFee;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) return;

    const activeUser = user || (await signInWithGoogle());
    if (!activeUser) {
      setErrorMsg('Please sign in with Google to place and track your order.');
      return;
    }

    const cleanName = customerName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);
    const cleanEmail = (activeUser.email || '').trim().slice(0, VALIDATION_LIMITS.EMAIL_MAX);
    const cleanPhone = customerPhone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX);
    const cleanAddress = shippingAddress.trim().slice(0, VALIDATION_LIMITS.ADDRESS_MAX);
    const cleanOrg = organizationName.trim().slice(0, VALIDATION_LIMITS.INSTITUTION_MAX);

    if (cleanName.length < VALIDATION_LIMITS.NAME_MIN) {
      setErrorMsg('Please enter the recipient full name.');
      return;
    }
    if (cleanPhone.length < VALIDATION_LIMITS.PHONE_MIN) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }
    if (cleanAddress.length < VALIDATION_LIMITS.ADDRESS_MIN) {
      setErrorMsg('Please enter the complete delivery address.');
      return;
    }

    setPlacingOrder(true);
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `orders/${orderId}`;

    try {
      const orderItems = items.slice(0, VALIDATION_LIMITS.MAX_ORDER_ITEMS).map((item) => ({
        bookId: item.book.id,
        title: item.book.title.slice(0, 140),
        quantity: item.quantity,
        unitPrice: item.book.pricePkr,
      }));

      const payload: Record<string, unknown> = {
        orderId,
        userId: activeUser.uid,
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: cleanPhone,
        shippingAddress: cleanAddress,
        paymentMethod,
        items: orderItems,
        totalAmount,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanOrg) {
        payload.organizationName = cleanOrg;
      }

      await setDoc(doc(db, 'orders', orderId), payload);
      const itemLines = orderItems
        .map((i) => `• ${i.title} (x${i.quantity}) - Rs.${(i.unitPrice * i.quantity).toLocaleString()}`)
        .join('\n');
      const waMsg = [
        `*New Order — Naimal Book Shop*`,
        `Order ID: ${orderId}`,
        `Customer: ${cleanName}`,
        `Phone: ${cleanPhone}`,
        `Address: ${cleanAddress}`,
        `Payment: ${paymentMethod === 'cash_on_delivery' ? 'Cash on Delivery' : 'Institutional Invoice'}`,
        `Books:\n${itemLines}`,
        `Total: PKR ${totalAmount.toLocaleString()}`,
      ].join('\n');
      setConfirmedSummaryText(waMsg);
      setConfirmedOrderId(orderId);
      setConfirmedTotal(totalAmount);
      onClearCart();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setErrorMsg('Unable to submit order. Please ensure you are signed in and try again.');
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-navy-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and Checkout"
    >
      <div className="w-full max-w-lg bg-surface-elevated h-full flex flex-col shadow-2xl border-l border-blue-200/80">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-navy-900" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-navy-900">Your Book Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrderId(null);
              onClose();
            }}
            aria-label="Close bag drawer"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrderId ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-royal-700">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h3 className="font-display text-xl font-bold text-navy-900">
                  Order Confirmed — Preparing Dispatch
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Thank you for ordering from Naimal Book Shop. Your order reference is{' '}
                <span className="font-mono font-semibold text-navy-900">{confirmedOrderId}</span>.
              </p>
              <div className="bg-surface-card border border-blue-200/80 rounded-lg p-4 flex items-center justify-between text-sm">
                <span className="text-slate-600">Total Payable</span>
                <span className="font-mono tabular-nums font-bold text-navy-900">
                  PKR {confirmedTotal.toLocaleString()}
                </span>
              </div>
              {confirmedSummaryText && (
                <a
                  href={`https://wa.me/923412170973?text=${encodeURIComponent(confirmedSummaryText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-sm font-bold text-ink-950 bg-gold-400 hover:bg-gold-500 rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Send Order Copy on WhatsApp (+92 341 2170973)</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrderId(null);
                  setConfirmedSummaryText('');
                  onClose();
                }}
                className="w-full py-3 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer"
              >
                Continue Browsing Books
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="font-display text-lg font-semibold text-navy-900">
                Your book bag is empty
              </p>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                Add textbooks, law volumes, or Cambridge editions from the catalog to proceed.
              </p>
            </div>
          ) : (
            <>
              {/* Free Delivery Notice */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-700">
                {subtotal >= FREE_DELIVERY_THRESHOLD ? (
                  <span className="font-semibold text-royal-700">
                    Free nationwide delivery unlocked on this order.
                  </span>
                ) : (
                  <span>
                    Add{' '}
                    <span className="font-mono font-semibold text-navy-900">
                      PKR {(FREE_DELIVERY_THRESHOLD - subtotal).toLocaleString()}
                    </span>{' '}
                    more for complimentary nationwide shipping (Orders over PKR 10,000).
                  </span>
                )}
              </div>

              {/* Line Items */}
              <ul className="divide-y divide-slate-200">
                {items.map(({ book, quantity }) => (
                  <li key={book.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-navy-900 leading-snug">
                        {book.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {book.author} · PKR {book.pricePkr.toLocaleString()} each
                      </p>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(book.id, -1)}
                            aria-label={`Decrease quantity of ${book.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:bg-slate-200 rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono tabular-nums text-xs font-semibold text-navy-900">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(book.id, 1)}
                            aria-label={`Increase quantity of ${book.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:bg-slate-200 rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(book.id)}
                          aria-label={`Remove ${book.title}`}
                          className="text-slate-400 hover:text-red-600 p-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="font-mono tabular-nums text-sm font-semibold text-navy-900 shrink-0">
                      PKR {(book.pricePkr * quantity).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>

              {/* Totals */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">PKR {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery</span>
                  <span className="font-mono tabular-nums">
                    {shippingFee === 0 ? 'Free' : `PKR ${shippingFee.toLocaleString()}`}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-navy-900">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">PKR {totalAmount.toLocaleString()}</span>
                </div>
              </div>

              {/* Checkout Verification Form */}
              <form onSubmit={handleCheckout} className="space-y-4 pt-2">
                <h3 className="font-display text-lg font-semibold text-navy-900">
                  Delivery &amp; Payment Verification
                </h3>

                {errorMsg && (
                  <div
                    role="alert"
                    className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg px-3.5 py-2.5"
                  >
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Recipient Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.NAME_MAX}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      maxLength={VALIDATION_LIMITS.PHONE_MAX}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+92 300 0000000"
                      className="w-full min-h-[40px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-org"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Institution (Optional)
                    </label>
                    <input
                      id="checkout-org"
                      type="text"
                      maxLength={VALIDATION_LIMITS.INSTITUTION_MAX}
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="School / University"
                      className="w-full min-h-[40px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Full Shipping Address
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    required
                    maxLength={VALIDATION_LIMITS.ADDRESS_MAX}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Street, Campus Department, City & Postal Code"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cash_on_delivery')}
                      className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        paymentMethod === 'cash_on_delivery'
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      COD (Pakistan Only)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('institutional_invoice')}
                      className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        paymentMethod === 'institutional_invoice'
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Institutional Invoice
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Cash on Delivery (COD) is available only inside Pakistan (not internationally).
                    Standard delivery fee is Rs. 400 (free above Rs. 10,000).
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={placingOrder}
                  className="w-full py-3.5 min-h-[44px] text-sm font-semibold text-white bg-royal-700 hover:bg-royal-600 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {placingOrder
                    ? 'Confirming Order...'
                    : user
                      ? `Place Order · PKR ${totalAmount.toLocaleString()}`
                      : 'Sign In with Google & Place Order'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
