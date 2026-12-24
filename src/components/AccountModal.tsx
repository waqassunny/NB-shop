import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Bell, LogOut, MessageCircle, Package, Phone, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  AccountType,
  BookOrder,
  BulkQuotation,
  ContactInquiry,
  InquiryStatus,
  OrderStatus,
  QuoteStatus,
  VALIDATION_LIMITS,
} from '../types/books';

export type AccountTab = 'profile' | 'orders' | 'quotes' | 'inquiries' | 'admin';

interface AccountModalProps {
  open: boolean;
  initialTab?: AccountTab;
  onClose: () => void;
}

export function AccountModal({ open, initialTab = 'profile', onClose }: AccountModalProps) {
  const {
    authReady,
    user,
    userProfile,
    isAdmin,
    needsRegistration,
    authError,
    signingIn,
    clearAuthError,
    adminOrders,
    adminQuotes,
    adminInquiries,
    pendingOrdersCount,
    pendingQuotesCount,
    newInquiriesCount,
    totalPendingAdminCount,
    signInWithGoogle,
    signOutUser,
    saveUserProfile,
    dismissRegistrationPrompt,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [institutionName, setInstitutionName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [orders, setOrders] = useState<BookOrder[]>([]);
  const [quotes, setQuotes] = useState<BulkQuotation[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  const isModalVisible = open || needsRegistration;

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab === 'admin' && !isAdmin ? 'profile' : initialTab);
    }
  }, [open, initialTab, isAdmin]);

  useEffect(() => {
    if (user) {
      setDisplayName(userProfile?.displayName || user.displayName || '');
      setAccountType(userProfile?.accountType || 'individual');
      setInstitutionName(userProfile?.institutionName || '');
      setPhone(userProfile?.phone || '');
    }
  }, [user, userProfile]);

  const loadAccountData = useCallback(async () => {
    if (!authReady || !user || !isModalVisible) return;
    setLoadingRecords(true);

    try {
      const ordersSnap = await getDocs(
        query(collection(db, 'orders'), where('userId', '==', user.uid), limit(25))
      );
      setOrders(ordersSnap.docs.map((d) => d.data() as BookOrder));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    }

    try {
      const quotesSnap = await getDocs(
        query(collection(db, 'bulkQuotes'), where('userId', '==', user.uid), limit(25))
      );
      setQuotes(quotesSnap.docs.map((d) => d.data() as BulkQuotation));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'bulkQuotes');
    }

    try {
      const inqSnap = await getDocs(
        query(collection(db, 'contactInquiries'), where('userId', '==', user.uid), limit(25))
      );
      setInquiries(inqSnap.docs.map((d) => d.data() as ContactInquiry));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'contactInquiries');
    }

    setLoadingRecords(false);
  }, [authReady, user, isModalVisible]);

  useEffect(() => {
    if (isModalVisible && user && activeTab !== 'profile' && activeTab !== 'admin') {
      loadAccountData();
    }
  }, [isModalVisible, user, activeTab, loadAccountData]);

  if (!isModalVisible) return null;

  const handleClose = () => {
    dismissRegistrationPrompt();
    clearAuthError();
    setProfileSavedMsg(null);
    setProfileErr(null);
    onClose();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr(null);
    setProfileSavedMsg(null);
    setSavingProfile(true);
    try {
      await saveUserProfile({
        displayName,
        accountType,
        institutionName,
        phone,
      });
      setProfileSavedMsg(
        userProfile
          ? 'Your profile has been updated.'
          : 'Registration complete! Your Naimal Book Shop account is ready.'
      );
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Unable to save registration.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAdminOrderStatus = async (orderId: string, status: OrderStatus) => {
    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleAdminQuoteStatus = async (quoteId: string, status: QuoteStatus) => {
    const path = `bulkQuotes/${quoteId}`;
    try {
      await updateDoc(doc(db, 'bulkQuotes', quoteId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleAdminInquiryStatus = async (inquiryId: string, status: InquiryStatus) => {
    const path = `contactInquiries/${inquiryId}`;
    try {
      await updateDoc(doc(db, 'contactInquiries', inquiryId), {
        status,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-surface-elevated rounded-2xl border border-blue-200/80 card-3d-surface-active max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-ink-950 text-white flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-gold-400">
              {needsRegistration
                ? 'Complete Account Registration'
                : 'Naimal Book Shop Account Portal'}
            </p>
            <h2 id="account-modal-title" className="font-display text-2xl font-bold mt-0.5">
              {user ? userProfile?.displayName || user.displayName || 'Registered Buyer' : 'Sign In & Register'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close account modal"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          {!user ? (
            <div className="max-w-md mx-auto py-8 text-center space-y-5">
              <UserCheck className="w-10 h-10 text-royal-700 mx-auto" />
              <div>
                <h3 className="font-display text-xl font-bold text-navy-900">
                  Sign in with Google
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Register as an individual reader or institutional buyer to place book orders,
                  submit bulk quotations, and track your fulfillment history.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg px-4 py-3 text-left"
                >
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={signInWithGoogle}
                className="w-full py-3 px-5 min-h-[44px] text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 disabled:opacity-65 disabled:cursor-wait rounded-lg transition-colors cursor-pointer"
              >
                {signingIn ? 'Opening Google Sign-In...' : 'Continue with Google Sign-In'}
              </button>
              <p className="text-[11px] text-slate-500">
                If a sign-in popup doesn&apos;t appear, check your browser&apos;s popup blocker icon
                in the address bar.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Navigation Tabs */}
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3 overflow-x-auto">
                <div className="flex items-center gap-2">
                  {(
                    [
                      { id: 'profile', label: 'Registration & Profile' },
                      { id: 'orders', label: 'My Orders' },
                      { id: 'quotes', label: 'Bulk Quotes' },
                      { id: 'inquiries', label: 'Inquiries' },
                      ...(isAdmin
                        ? [
                            {
                              id: 'admin' as const,
                              label: `Fulfillment Desk${
                                totalPendingAdminCount > 0 ? ` (${totalPendingAdminCount})` : ''
                              }`,
                            },
                          ]
                        : []),
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        activeTab === tab.id
                          ? 'bg-navy-900 text-white'
                          : tab.id === 'admin' && totalPendingAdminCount > 0
                            ? 'bg-gold-400 text-ink-950 hover:bg-gold-500 font-bold'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    handleClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-red-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>

              {/* Profile / Registration Tab */}
              {activeTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-5">
                  {needsRegistration && !profileSavedMsg && (
                    <div className="bg-blue-50 border border-blue-200 text-navy-900 text-sm rounded-lg px-4 py-3">
                      Welcome! Please confirm your registration details below to activate
                      institutional ordering and quotation tracking.
                    </div>
                  )}

                  {profileErr && (
                    <div
                      role="alert"
                      className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-3"
                    >
                      {profileErr}
                    </div>
                  )}

                  {profileSavedMsg && (
                    <div
                      role="status"
                      className="bg-blue-50 border border-blue-200 text-navy-900 text-sm rounded-lg px-4 py-3"
                    >
                      {profileSavedMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-name"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.NAME_MAX}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Verified Google Email
                      </label>
                      <input
                        type="email"
                        readOnly
                        value={user.email || ''}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-100 border border-slate-200 rounded-lg text-slate-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Account Type
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setAccountType('individual')}
                        className={`py-2.5 px-4 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          accountType === 'individual'
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        Individual Reader / Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setAccountType('institution')}
                        className={`py-2.5 px-4 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          accountType === 'institution'
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        School / University / Library / Corporate
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-inst"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Institution / Organization Name
                      </label>
                      <input
                        id="reg-inst"
                        type="text"
                        maxLength={VALIDATION_LIMITS.INSTITUTION_MAX}
                        value={institutionName}
                        onChange={(e) => setInstitutionName(e.target.value)}
                        placeholder="Optional for individuals"
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Phone / WhatsApp Number
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        maxLength={VALIDATION_LIMITS.PHONE_MAX}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 300 0000000"
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-royal-700 focus:bg-surface-elevated"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-6 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-royal-700 hover:bg-royal-600 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                    >
                      {savingProfile
                        ? 'Saving...'
                        : userProfile
                          ? 'Update Profile'
                          : 'Complete Registration'}
                    </button>
                  </div>
                </form>
              )}

              {/* My Orders Tab */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  {loadingRecords ? (
                    <p className="text-sm text-slate-500 py-8 text-center">Loading orders...</p>
                  ) : orders.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
                      <Package className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-navy-900">No orders placed yet</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Books ordered from the catalog will appear here with status tracking.
                      </p>
                    </div>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.orderId}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-navy-900">
                            {order.orderId}
                          </span>
                          <span className="text-xs font-semibold text-royal-700 capitalize">
                            Status: {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {order.items.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                          <span className="text-slate-500">{order.shippingAddress}</span>
                          <span className="font-mono tabular-nums font-bold text-navy-900">
                            PKR {order.totalAmount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* My Bulk Quotes Tab */}
              {activeTab === 'quotes' && (
                <div className="space-y-4">
                  {loadingRecords ? (
                    <p className="text-sm text-slate-500 py-8 text-center">Loading quotations...</p>
                  ) : quotes.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-sm font-semibold text-navy-900">
                        No bulk quotation requests yet
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Submit an institutional request to receive special bulk pricing.
                      </p>
                    </div>
                  ) : (
                    quotes.map((quote) => (
                      <div
                        key={quote.quoteId}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-navy-900">
                            {quote.institutionName}
                          </span>
                          <span className="text-xs font-semibold text-royal-700 capitalize">
                            Status: {quote.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          <span className="font-mono font-semibold">{quote.estimatedCopies}</span>{' '}
                          copies · {quote.categories.join(', ')}
                        </p>
                        <p className="text-xs text-slate-500">{quote.notes}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* My Inquiries Tab */}
              {activeTab === 'inquiries' && (
                <div className="space-y-4">
                  {loadingRecords ? (
                    <p className="text-sm text-slate-500 py-8 text-center">Loading inquiries...</p>
                  ) : inquiries.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-sm font-semibold text-navy-900">No inquiries submitted</p>
                    </div>
                  ) : (
                    inquiries.map((inq) => (
                      <div
                        key={inq.inquiryId}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-navy-900">{inq.subject}</span>
                          <span className="text-xs font-semibold text-royal-700 capitalize">
                            {inq.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{inq.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Admin Fulfillment Desk */}
              {activeTab === 'admin' && isAdmin && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-navy-900">
                      <ShieldCheck className="w-5 h-5 text-royal-700" />
                      <h3 className="font-display text-lg font-bold">
                        Live Shop Fulfillment Desk
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gold-100 text-ink-950 text-[11px] font-bold border border-gold-400">
                      <Bell className="w-3.5 h-3.5 text-royal-700" aria-hidden="true" />
                      <span>
                        {pendingOrdersCount} Pending Orders · {pendingQuotesCount} Quotes ·{' '}
                        {newInquiriesCount} New Messages
                      </span>
                    </span>
                  </div>

                  {/* Customer Orders */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Storefront Orders ({adminOrders.length})
                    </h4>
                    {adminOrders.length === 0 ? (
                      <div className="bg-surface-soft border border-blue-200/80 rounded-xl p-6 text-center text-xs text-slate-600">
                        No orders recorded in Firestore yet. When a customer places an order, it
                        appears here in real time.
                      </div>
                    ) : (
                      adminOrders.map((order) => (
                        <div
                          key={order.orderId}
                          className={`border rounded-xl p-4 space-y-2.5 ${
                            order.status === 'pending'
                              ? 'bg-gold-100/45 border-gold-400'
                              : 'bg-surface-soft border-blue-200/80'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold text-navy-900">
                                {order.customerName}{' '}
                                <span className="font-mono text-xs font-normal text-slate-500">
                                  ({order.orderId})
                                </span>
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {order.customerEmail}
                                {order.organizationName ? ` · ${order.organizationName}` : ''}
                              </p>
                            </div>

                            <select
                              value={order.status}
                              onChange={(e) =>
                                handleAdminOrderStatus(order.orderId, e.target.value as OrderStatus)
                              }
                              aria-label={`Order status for ${order.orderId}`}
                              className="px-2.5 py-1.5 text-xs font-semibold bg-surface-elevated border border-blue-200 rounded-md cursor-pointer"
                            >
                              <option value="pending">pending</option>
                              <option value="confirmed">confirmed</option>
                              <option value="dispatched">dispatched</option>
                              <option value="delivered">delivered</option>
                              <option value="returned">returned</option>
                            </select>
                          </div>

                          <div className="bg-surface-elevated border border-blue-200/70 rounded-lg p-2.5 text-xs space-y-1">
                            {order.items.map((item, idx) => (
                              <div key={`${order.orderId}-${idx}`} className="flex justify-between gap-2">
                                <span className="font-medium text-ink-950">
                                  {item.title} × {item.quantity}
                                </span>
                                <span className="font-mono tabular-nums text-slate-600">
                                  Rs. {(item.unitPrice * item.quantity).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                            <div className="space-y-0.5 text-slate-700">
                              <p>
                                <span className="font-semibold">Address:</span> {order.shippingAddress}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                                <a
                                  href={`tel:${order.customerPhone}`}
                                  className="inline-flex items-center gap-1 font-mono font-semibold text-royal-700 hover:underline"
                                >
                                  <Phone className="w-3 h-3" aria-hidden="true" />
                                  <span>{order.customerPhone}</span>
                                </a>
                                <a
                                  href={`https://wa.me/${order.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                                    `Salam ${order.customerName}, your order ${order.orderId} (PKR ${order.totalAmount.toLocaleString()}) at Naimal Book Shop has been received!`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-ink-950 hover:text-royal-700 underline"
                                >
                                  <MessageCircle className="w-3 h-3" aria-hidden="true" />
                                  <span>Message Buyer on WhatsApp</span>
                                </a>
                              </div>
                            </div>

                            <div className="text-right">
                              <p className="font-mono tabular-nums text-sm font-bold text-navy-900">
                                PKR {order.totalAmount.toLocaleString()}
                              </p>
                              <p className="text-[11px] text-slate-500 uppercase">
                                {order.paymentMethod.replace(/_/g, ' ')}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Bulk Quotes */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Bulk Quotation Requests ({adminQuotes.length})
                    </h4>
                    {adminQuotes.map((quote) => (
                      <div
                        key={quote.quoteId}
                        className="bg-surface-soft border border-blue-200/80 rounded-lg p-3.5 flex flex-wrap items-start justify-between gap-3"
                      >
                        <div className="space-y-1 max-w-md">
                          <p className="text-xs font-bold text-navy-900">
                            {quote.institutionName} ({quote.estimatedCopies} copies)
                          </p>
                          <p className="text-xs text-slate-600">
                            {quote.contactPerson} · {quote.contactPhone} · {quote.contactEmail}
                          </p>
                          <p className="text-[11px] text-slate-500">{quote.notes}</p>
                        </div>
                        <select
                          value={quote.status}
                          onChange={(e) =>
                            handleAdminQuoteStatus(quote.quoteId, e.target.value as QuoteStatus)
                          }
                          aria-label={`Quotation status for ${quote.quoteId}`}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-surface-elevated border border-blue-200 rounded-md cursor-pointer"
                        >
                          <option value="submitted">submitted</option>
                          <option value="reviewing">reviewing</option>
                          <option value="quoted">quoted</option>
                          <option value="fulfilled">fulfilled</option>
                        </select>
                      </div>
                    ))}
                  </div>

                  {/* Customer Inquiries */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Contact Form Inquiries ({adminInquiries.length})
                    </h4>
                    {adminInquiries.map((inq) => (
                      <div
                        key={inq.inquiryId}
                        className="bg-surface-soft border border-blue-200/80 rounded-lg p-3.5 flex flex-wrap items-start justify-between gap-3"
                      >
                        <div className="space-y-1 max-w-md">
                          <p className="text-xs font-bold text-navy-900">{inq.subject}</p>
                          <p className="text-xs text-slate-600">
                            {inq.name} · {inq.email}
                            {inq.phone ? ` · ${inq.phone}` : ''}
                          </p>
                          <p className="text-xs text-slate-700">{inq.message}</p>
                        </div>
                        <select
                          value={inq.status}
                          disabled={inq.status === 'closed'}
                          onChange={(e) =>
                            handleAdminInquiryStatus(inq.inquiryId, e.target.value as InquiryStatus)
                          }
                          aria-label={`Inquiry status for ${inq.inquiryId}`}
                          className="px-2.5 py-1.5 text-xs font-semibold bg-surface-elevated border border-blue-200 rounded-md cursor-pointer disabled:opacity-60"
                        >
                          <option value="new">new</option>
                          <option value="responded">responded</option>
                          <option value="closed">closed</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
