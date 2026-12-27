import { useState, type FormEvent } from 'react';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
  type CartEntry,
  type Order,
} from '../types.ts';
import { auth } from '../lib/firebase.ts';
import { formatDateTime, formatINR } from '../utils/format.ts';

interface CartDrawerProps {
  open: boolean;
  cart: CartEntry[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onOrderPlaced: (order: Order) => void;
  onViewOrders: () => void;
}

export function CartDrawer({
  open,
  cart,
  onClose,
  onUpdateQty,
  onRemove,
  onOrderPlaced,
  onViewOrders,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee =
    subtotal === 0 ? 0 : subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const totalAmount = subtotal + deliveryFee;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  const productItems = cart.filter((c) => c.itemType === 'product');
  const menuItems = cart.filter((c) => c.itemType === 'menu');

  const handleClose = () => {
    setError('');
    if (step === 'success') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (auth.currentUser) {
        try {
          const token = await auth.currentUser.getIdToken();
          headers['Authorization'] = `Bearer ${token}`;
        } catch {
          // guest order fallback
        }
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress,
          city,
          postalCode,
          notes,
          items: cart.map((c) => ({
            itemType: c.itemType,
            itemId: c.itemId,
            quantity: c.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not place your order.');
      }

      setConfirmedOrder(data.order as Order);
      setStep('success');
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setShippingAddress('');
      setCity('');
      setPostalCode('');
      setNotes('');
      onOrderPlaced(data.order as Order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderRow = (item: CartEntry) => (
    <div key={item.key} className="py-3.5 first:pt-0 flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mb-0.5">
          {item.subtitle}
        </p>
        <h3 className="text-sm font-semibold text-[#172337] dark:text-[#f1f5f9] leading-snug">
          {item.name}
        </h3>
        <p className="text-sm font-bold text-[#172337] dark:text-[#f1f5f9] tabular-nums mt-1">
          {formatINR(item.unitPrice)}
        </p>
      </div>

      <div className="flex flex-col items-end gap-2 shrink-0">
        <div
          className={`flex items-center border rounded-lg ${
            item.itemType === 'menu'
              ? 'border-[#fc8019]/40 bg-[#fff7ed] dark:bg-[#431407]'
              : 'border-[#2874f0]/30 bg-[#eff6ff] dark:bg-[#172554]'
          }`}
        >
          <button
            type="button"
            onClick={() => onUpdateQty(item.key, -1)}
            aria-label={`Decrease quantity of ${item.name}`}
            className={`w-8 h-8 flex items-center justify-center cursor-pointer ${
              item.itemType === 'menu'
                ? 'text-[#ea580c] dark:text-[#fdba74]'
                : 'text-[#1857c2] dark:text-[#93c5fd]'
            }`}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-6 text-center text-xs font-bold tabular-nums text-[#172337] dark:text-[#f1f5f9]">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQty(item.key, 1)}
            aria-label={`Increase quantity of ${item.name}`}
            className={`w-8 h-8 flex items-center justify-center cursor-pointer ${
              item.itemType === 'menu'
                ? 'text-[#ea580c] dark:text-[#fdba74]'
                : 'text-[#1857c2] dark:text-[#93c5fd]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => onRemove(item.key)}
          className="inline-flex items-center gap-1 text-xs text-[#64748b] dark:text-[#94a3b8] hover:text-[#e23744] cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
          Remove
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <aside
        className="w-full max-w-md bg-white dark:bg-[#111827] h-full flex flex-col shadow-2xl border-l border-[#e3e7ee] dark:border-[#1e293b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#e3e7ee] dark:border-[#1e293b] bg-[#0c1b3a] text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">
              {step === 'cart'
                ? 'Your Bag'
                : step === 'checkout'
                  ? 'Cash on Delivery Checkout'
                  : 'Order Confirmed'}
            </h2>
            {step !== 'success' && (
              <p className="text-xs text-[#cbd5e1] mt-0.5 tabular-nums">
                {cart.reduce((sum, i) => sum + i.quantity, 0)} items · No online payment
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'cart' && cart.length > 0 && (
          <div className="px-6 py-3 bg-[#eff6ff] dark:bg-[#172554]/60 border-b border-[#e3e7ee] dark:border-[#1e293b]">
            <p className="text-xs font-medium text-[#172337] dark:text-[#f1f5f9] mb-1.5 tabular-nums">
              {remainingForFree === 0
                ? 'You unlocked free delivery on this order!'
                : `Add ${formatINR(remainingForFree)} more to unlock free delivery`}
            </p>
            <div className="h-1.5 rounded-full bg-white dark:bg-[#0b1120] overflow-hidden">
              <div
                className="h-full bg-[#16803c] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'success' && confirmedOrder ? (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-[#f0fdf4] dark:bg-[#052e16] border border-[#bbf7d0] dark:border-[#166534] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#16803c] dark:text-[#4ade80] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#166534] dark:text-[#86efac]">
                    Order {confirmedOrder.orderNumber} Confirmed
                  </p>
                  <p className="text-xs text-[#166534] dark:text-[#bbf7d0] mt-1 leading-relaxed">
                    Thank you, {confirmedOrder.customerName}. Please keep{' '}
                    <strong className="tabular-nums">
                      {formatINR(confirmedOrder.totalAmount)}
                    </strong>{' '}
                    ready for Cash on Delivery.
                  </p>
                </div>
              </div>

              <div className="border border-[#e3e7ee] dark:border-[#1e293b] rounded-xl divide-y divide-[#e3e7ee] dark:divide-[#1e293b] text-sm">
                <div className="p-4 flex justify-between">
                  <span className="text-[#64748b] dark:text-[#94a3b8]">Placed</span>
                  <span className="text-[#172337] dark:text-[#f1f5f9] tabular-nums">
                    {formatDateTime(confirmedOrder.createdAt)}
                  </span>
                </div>
                <div className="p-4 flex justify-between">
                  <span className="text-[#64748b] dark:text-[#94a3b8]">Payment</span>
                  <span className="text-[#172337] dark:text-[#f1f5f9] font-semibold">
                    Cash on Delivery
                  </span>
                </div>
                <div className="p-4">
                  <p className="text-[#64748b] dark:text-[#94a3b8] text-xs mb-1">
                    Delivery Address
                  </p>
                  <p className="text-[#172337] dark:text-[#f1f5f9] leading-snug">
                    {confirmedOrder.shippingAddress}, {confirmedOrder.city}{' '}
                    {confirmedOrder.postalCode}
                  </p>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-1 tabular-nums">
                    Phone: {confirmedOrder.customerPhone}
                  </p>
                </div>
                <div className="p-4 space-y-2">
                  {confirmedOrder.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs">
                      <span className="text-[#475569] dark:text-[#cbd5e1] pr-3">
                        {item.quantity} × {item.name}
                        {item.restaurantName ? ` (${item.restaurantName})` : ''}
                      </span>
                      <span className="tabular-nums text-[#172337] dark:text-[#f1f5f9] shrink-0">
                        {formatINR(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-11 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-sm font-semibold text-[#172337] dark:text-[#f1f5f9] hover:bg-[#f8fafc] dark:hover:bg-[#1e293b] cursor-pointer whitespace-nowrap"
                >
                  Print receipt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onViewOrders();
                  }}
                  className="flex-1 h-11 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Track in Orders
                </button>
              </div>
            </div>
          ) : step === 'cart' ? (
            cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <p className="text-base font-bold text-[#172337] dark:text-[#f1f5f9]">
                  Your bag is empty
                </p>
                <p className="text-sm text-[#64748b] dark:text-[#94a3b8] mt-2 max-w-xs leading-relaxed">
                  Add products from our store or fresh dishes from any restaurant menu to place
                  a Cash on Delivery order.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-6 h-10 px-5 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-sm font-semibold cursor-pointer"
                >
                  Browse catalog
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {productItems.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-[#2874f0] mb-3 pb-2 border-b border-[#e3e7ee] dark:border-[#1e293b]">
                      Store Products ({productItems.reduce((s, i) => s + i.quantity, 0)})
                    </p>
                    <div className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b]">
                      {productItems.map(renderRow)}
                    </div>
                  </div>
                )}

                {menuItems.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-[#fc8019] mb-3 pb-2 border-b border-[#e3e7ee] dark:border-[#1e293b]">
                      Restaurant Dishes ({menuItems.reduce((s, i) => s + i.quantity, 0)})
                    </p>
                    <div className="divide-y divide-[#e3e7ee] dark:divide-[#1e293b]">
                      {menuItems.map(renderRow)}
                    </div>
                  </div>
                )}
              </div>
            )
          ) : (
            <form id="cod-checkout-form" onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-[#fef2f2] dark:bg-[#450a0a] border border-[#fecaca] dark:border-[#991b1b] text-xs text-[#991b1b] dark:text-[#fca5a5]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
                  Full name
                </label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Abinaya V"
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
                    Phone number
                  </label>
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
                  Delivery address
                </label>
                <textarea
                  required
                  rows={2}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Door no., street name, landmark"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
                    City
                  </label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Chennai"
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
                    Postal code
                  </label>
                  <input
                    required
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="600004"
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172337] dark:text-[#f1f5f9] mb-1.5">
                  Order notes (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call on arrival, spice preference, etc."
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#334155] text-sm focus:border-[#2874f0] focus:outline-none"
                />
              </div>

              <div className="p-3.5 rounded-lg bg-[#f1f3f6] dark:bg-[#0b1120] border border-[#e3e7ee] dark:border-[#1e293b] text-xs text-[#475569] dark:text-[#cbd5e1]">
                Payment method: <strong className="text-[#172337] dark:text-[#f1f5f9]">Cash on Delivery (COD)</strong>.
                No online card or UPI payment is collected.
              </div>
            </form>
          )}
        </div>

        {step !== 'success' && cart.length > 0 && (
          <div className="px-6 py-5 border-t border-[#e3e7ee] dark:border-[#1e293b] bg-[#f8fafc] dark:bg-[#0b1120] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#64748b] dark:text-[#94a3b8]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#172337] dark:text-[#f1f5f9]">
                  {formatINR(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748b] dark:text-[#94a3b8]">
                <span>Delivery</span>
                <span className="tabular-nums text-[#16803c] dark:text-[#4ade80] font-semibold">
                  {deliveryFee === 0 ? 'Free' : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#e3e7ee] dark:border-[#1e293b] font-bold text-[#172337] dark:text-[#f1f5f9]">
                <span>Total (Pay on Delivery)</span>
                <span className="tabular-nums">{formatINR(totalAmount)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-11 rounded-lg bg-[#2874f0] hover:bg-[#1857c2] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Proceed to Cash on Delivery
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  disabled={submitting}
                  className="h-11 px-4 rounded-lg border border-[#e3e7ee] dark:border-[#334155] text-sm font-semibold text-[#172337] dark:text-[#f1f5f9] hover:bg-white dark:hover:bg-[#1e293b] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="cod-checkout-form"
                  disabled={submitting}
                  className="flex-1 h-11 rounded-lg bg-[#fc8019] hover:bg-[#e86e0c] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  {submitting ? 'Placing order...' : `Place Order · ${formatINR(totalAmount)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
