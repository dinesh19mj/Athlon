'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Share2,
  Heart,
  MapPin,
  ShieldCheck,
  Store,
  CheckCircle2,
  MessageSquare,
  BadgeIndianRupee,
  AlertCircle,
  Truck,
  ShoppingBag,
  Loader2,
  X,
  Check,
} from 'lucide-react';
import {
  MarketProduct,
  MarketplaceApi,
} from '@/lib/api/marketplace';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { AuthModal } from '@/components/auth/AuthModal';

function formatCondition(cond?: string): string {
  if (!cond) return 'Pre-Owned';
  const map: Record<string, string> = {
    NEW: 'Brand New',
    LIKE_NEW: 'Like New',
    EXCELLENT: 'Excellent',
    GOOD: 'Good',
    FAIR: 'Fair',
  };
  return map[cond.toUpperCase()] || cond.replace(/_/g, ' ');
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params?.productId as string;

  const [product, setProduct] = useState<MarketProduct | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Buy / Checkout Modal State
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [buyerAddress, setBuyerAddress] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COMMUNITY_ESCROW');
  const [buying, setBuying] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState('');

  // Offer Modal State
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [offeredAmount, setOfferedAmount] = useState('');
  const [offerSuccess, setOfferSuccess] = useState(false);

  // Enquiry Modal State
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [enquirySuccess, setEnquirySuccess] = useState(false);

  // Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    async function loadProduct() {
      if (!productId) return;
      setLoading(true);
      const data = await MarketplaceApi.getProductById(productId);
      setProduct(data);
      if (data) {
        setIsWishlisted(MarketplaceApi.isWishlisted(data.id));
      }
      setLoading(false);
    }
    loadProduct();
  }, [productId]);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    if (!product) return;
    const nextState = await MarketplaceApi.toggleWishlist(product.id);
    setIsWishlisted(nextState);
  };

  const handleShare = () => {
    if (!product) return;
    if (navigator.share) {
      navigator.share({ title: product.name, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  const handleBuyNowClick = () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsBuyModalOpen(true);
  };

  const handleMakeOfferClick = () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsOfferModalOpen(true);
  };

  const handleEnquireClick = () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsEnquiryModalOpen(true);
  };

  const handleSubmitPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !buyerAddress) return;
    setBuying(true);
    try {
      const res = await MarketplaceApi.createOrder({
        productId: product.id,
        buyerUserId: useAuthStore.getState().userId || 'athlete-buyer',
        buyerName: useAuthStore.getState().userEmail?.split('@')[0] || 'Athlon Athlete',
        buyerPhone,
        shippingAddress: buyerAddress,
        paymentMethod,
      });
      setConfirmedOrderNumber(res.orderNumber || 'MKT-' + Date.now());
      setOrderSuccess(true);
    } catch {
      alert('Could not process order. Please try again.');
    } finally {
      setBuying(false);
    }
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !offeredAmount) return;
    await MarketplaceApi.makeOffer(product.id, Number(offeredAmount));
    setOfferSuccess(true);
    setTimeout(() => {
      setOfferSuccess(false);
      setIsOfferModalOpen(false);
      setOfferedAmount('');
    }, 2000);
  };

  const handleSubmitEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setEnquirySuccess(true);
    setTimeout(() => {
      setEnquirySuccess(false);
      setIsEnquiryModalOpen(false);
      setEnquiryMessage('');
    }, 2000);
  };

  if (loading) {
    return (
      <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-3 pb-28 space-y-4">
        <div className="h-9 w-32 rounded-xl bg-card animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="aspect-[4/3] rounded-2xl bg-card animate-pulse border border-border/60" />
          <div className="space-y-3">
            <div className="h-5 w-40 rounded-lg bg-card animate-pulse" />
            <div className="h-8 w-3/4 rounded-lg bg-card animate-pulse" />
            <div className="h-24 rounded-2xl bg-card animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-card border border-border/80 flex items-center justify-center mx-auto text-text-muted">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-black text-foreground">Gear Not Found</h2>
        <p className="text-xs text-text-muted">
          This listing may have been sold, paused, or removed by the seller.
        </p>
        <div className="pt-2">
          <Link
            href="/market"
            className="inline-flex items-center justify-center h-10 px-5 rounded-xl text-xs font-black bg-primary text-primary-foreground hover:brightness-110 transition-all"
          >
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  const isShop = product.sellerType === 'SHOP';
  const gallery = product.images?.length > 0 ? product.images : [product.primaryImage];
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;
  const sellerInitial = (product.sellerName || 'A').charAt(0).toUpperCase();

  return (
    <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-3 pb-28 sm:pb-16 space-y-4 animate-in fade-in duration-200">
      {/* ─── 1. Compact Top Bar ─── */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="h-9 px-3 rounded-xl bg-card border border-border/80 text-foreground/80 hover:text-foreground inline-flex items-center gap-1.5 text-xs font-bold active:scale-95 transition-all shadow-xs cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleWishlist}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all active:scale-95 shadow-xs cursor-pointer ${
              isWishlisted
                ? 'border-error/40 text-error bg-error/10'
                : 'border-border/80 text-foreground/75 hover:text-foreground bg-card'
            }`}
            aria-label="Wishlist"
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="h-9 px-3 rounded-xl border border-border/80 text-foreground/75 hover:text-foreground bg-card inline-flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 shadow-xs cursor-pointer"
            aria-label="Share"
          >
            {copiedShare ? (
              <>
                <Check className="w-3.5 h-3.5 text-primary" />
                <span className="text-primary">Copied</span>
              </>
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* ─── 2. Main 2-Column Layout ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-8 items-start">
        {/* Left: Adaptive Image Gallery (Portrait & Landscape Safe) */}
        <div className="space-y-2.5">
          <div className="relative h-[290px] sm:h-[380px] w-full rounded-2xl overflow-hidden border border-border/80 bg-surface shadow-xs flex items-center justify-center group">
            {/* Soft ambient blurred backdrop so portrait & wide landscape photos blend naturally */}
            <img
              src={gallery[activeImageIdx] || product.primaryImage}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-25 pointer-events-none select-none"
            />

            {/* Uncropped Main Product Photo */}
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              className="relative z-10 w-full h-full flex items-center justify-center p-2.5 cursor-zoom-in focus:outline-none"
              aria-label="View full image"
            >
              <img
                src={gallery[activeImageIdx] || product.primaryImage}
                alt={product.name}
                className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg drop-shadow-sm"
              />
            </button>

            {/* Prev / Next Navigation Arrows */}
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((prev) => (prev === 0 ? gallery.length - 1 : prev - 1))}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-card/90 border border-border/80 hover:border-primary/50 hover:text-primary backdrop-blur-md text-foreground flex items-center justify-center shadow-xs transition-all active:scale-95 cursor-pointer"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((prev) => (prev === gallery.length - 1 ? 0 : prev + 1))}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-card/90 border border-border/80 hover:border-primary/50 hover:text-primary backdrop-blur-md text-foreground flex items-center justify-center shadow-xs transition-all active:scale-95 cursor-pointer"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails (Uncropped for Portrait & Landscape) */}
          {gallery.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar py-0.5">
              {gallery.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 bg-surface p-0.5 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    activeImageIdx === idx
                      ? 'border-primary shadow-xs'
                      : 'border-border/70 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`View ${idx + 1}`} className="max-w-full max-h-full w-auto h-auto object-contain rounded-md" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info, Price, Actions & Seller */}
        <div className="space-y-4">
          {/* Title & Breadcrumb */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-text-muted flex-wrap">
                <span>{product.sport}</span>
                <span>·</span>
                <span>{product.categoryName}</span>
                <span>·</span>
                <span className="text-primary">{product.brand}</span>
              </div>

              <span
                className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider border shrink-0"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 28%, transparent)',
                  color: 'var(--athlon-primary)',
                }}
              >
                {formatCondition(product.condition)}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight leading-snug">
              {product.name}
            </h1>
          </div>

          {/* Pricing + Action Card */}
          <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-xs">
            {/* Top: Price & Value Summary */}
            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-[26px] sm:text-3xl font-black tracking-tight tabular-nums text-foreground leading-none">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>

                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-xs font-medium tabular-nums text-text-muted line-through">
                        ₹{product.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  {discountPct !== null && product.originalPrice ? (
                    <p className="text-[11.5px] font-bold text-primary">
                      You save ₹{(product.originalPrice - product.price).toLocaleString('en-IN')} ({discountPct}% off)
                    </p>
                  ) : (
                    <p className="text-[11px] text-text-muted">
                      Direct community sale · Zero buyer markup
                    </p>
                  )}
                </div>

                {product.negotiable && (
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold border shrink-0"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      borderColor: 'color-mix(in srgb, var(--athlon-primary) 26%, transparent)',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    Negotiable
                  </span>
                )}
              </div>
            </div>

            {/* Bottom: Action Zone */}
            <div className="p-3.5 border-t border-border/60 bg-surface/50 space-y-2">
              <button
                type="button"
                onClick={handleBuyNowClick}
                className="w-full h-11 px-4 rounded-xl bg-primary text-primary-foreground text-[13px] font-black tracking-tight flex items-center justify-center gap-2 active:scale-[0.985] hover:brightness-110 transition-all cursor-pointer"
                style={{ boxShadow: '0 4px 14px var(--athlon-primary-glow)' }}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Buy Now</span>
              </button>

              <div className={`grid gap-2 ${product.negotiable ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {product.negotiable && (
                  <button
                    type="button"
                    onClick={handleMakeOfferClick}
                    className="h-10 px-3 rounded-xl bg-card border border-border/80 hover:border-primary/50 text-foreground hover:text-primary text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all shadow-2xs cursor-pointer"
                  >
                    <BadgeIndianRupee className="w-4 h-4 text-primary shrink-0" />
                    <span>Make Offer</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleEnquireClick}
                  className="h-10 px-3 rounded-xl bg-card border border-border/80 hover:border-primary/50 text-foreground hover:text-primary text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all shadow-2xs cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                  <span>Ask Seller</span>
                </button>
              </div>
            </div>
          </div>

          {/* Seller Card */}
          <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-xs">
            <div className="p-3.5 flex items-center gap-3">
              {product.sellerAvatar ? (
                <img
                  src={product.sellerAvatar}
                  alt={product.sellerName}
                  className="w-11 h-11 rounded-full object-cover border border-border/80 shrink-0"
                />
              ) : (
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center font-black text-sm border shrink-0"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 25%, transparent)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  {sellerInitial}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-black text-foreground truncate leading-tight">
                    {product.sellerName}
                  </span>
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted shrink-0">
                    Seller
                  </span>
                </div>

                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    {isShop ? (
                      <>
                        <Store className="w-3 h-3 shrink-0" />
                        <span>Verified Shop</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        <span>Verified Player</span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {product.location && (
              <div className="px-3.5 py-2 border-t border-border/60 bg-surface/50 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground/80 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate">{product.location}</span>
                </span>
                <span className="text-[10.5px] font-medium text-text-muted shrink-0">
                  {isShop ? 'Pro Storefront' : 'Community Seller'}
                </span>
              </div>
            )}
          </div>

          {/* Description & Specs Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-4 shadow-xs">
            <div className="space-y-1.5">
              <h2 className="text-[11px] font-black uppercase tracking-wider text-text-muted">
                Description
              </h2>
              <p className="text-[13px] text-foreground/85 leading-relaxed whitespace-pre-line">
                {product.description || 'No additional description provided by the seller.'}
              </p>
            </div>

            {product.attributes && Object.keys(product.attributes).length > 0 && (
              <div className="space-y-2 pt-3 border-t border-border/60">
                <h2 className="text-[11px] font-black uppercase tracking-wider text-text-muted">
                  Specifications
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(product.attributes).map(([key, value]) => (
                    <div
                      key={key}
                      className="p-2.5 rounded-xl bg-surface border border-border/70 flex flex-col"
                    >
                      <span className="text-[9.5px] font-bold text-text-muted uppercase tracking-wider">
                        {key}
                      </span>
                      <span className="text-xs font-bold text-foreground mt-0.5 truncate">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Buy / Instant Checkout Modal ─── */}
      {isBuyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsBuyModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-border/80 bg-card shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
            <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-border/70 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-black text-foreground leading-tight">Complete Purchase</h3>
                <p className="text-[11px] text-text-muted truncate">{product.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsBuyModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-surface border border-border/80 text-text-muted hover:text-foreground flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {orderSuccess ? (
              <div className="p-6 text-center space-y-3">
                <div
                  className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center border"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 30%, transparent)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-base font-black text-foreground">Order Placed!</h4>
                <p className="text-xs font-mono font-bold text-foreground bg-surface border border-border/80 py-1.5 px-3 rounded-lg inline-block">
                  Order ID: {confirmedOrderNumber}
                </p>
                <p className="text-xs text-text-muted">
                  Seller has been notified to prepare and dispatch your gear.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsBuyModalOpen(false);
                    setOrderSuccess(false);
                    router.push('/market/my');
                  }}
                  className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-xs font-black cursor-pointer"
                >
                  View in My Store
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitPurchase} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
                <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-1.5 text-xs">
                  <div className="flex justify-between text-text-muted">
                    <span>Gear Price</span>
                    <span className="font-mono font-semibold text-foreground">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-text-muted">
                    <span>Insured Sports Courier</span>
                    <span className="font-mono font-semibold text-foreground">₹150</span>
                  </div>
                  <div className="flex justify-between font-black text-foreground pt-2 border-t border-border/70 text-sm">
                    <span>Total</span>
                    <span className="font-mono text-primary">
                      ₹{(product.price + 150).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-bold text-foreground/80 block">Delivery Address *</label>
                  <textarea
                    required
                    rows={2}
                    value={buyerAddress}
                    onChange={(e) => setBuyerAddress(e.target.value)}
                    placeholder="House/Apartment, Street, Landmark, City, Pincode"
                    className="w-full p-3 rounded-xl border border-border/80 bg-surface text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-bold text-foreground/80 block">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full h-10 px-3 rounded-xl border border-border/80 bg-surface text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11.5px] font-bold text-foreground/80 block">Payment Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('COMMUNITY_ESCROW')}
                      className={`p-3 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                        paymentMethod === 'COMMUNITY_ESCROW'
                          ? 'border-primary bg-primary/10'
                          : 'border-border/80 bg-surface'
                      }`}
                    >
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                        Escrow
                      </span>
                      <span className="text-[10px] text-text-muted">Held until delivered</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('COD')}
                      className={`p-3 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                        paymentMethod === 'COD'
                          ? 'border-primary bg-primary/10'
                          : 'border-border/80 bg-surface'
                      }`}
                    >
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-primary shrink-0" />
                        Cash on Delivery
                      </span>
                      <span className="text-[10px] text-text-muted">Pay on arrival</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsBuyModalOpen(false)}
                    className="h-10 px-4 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground/80 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={buying}
                    className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {buying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <span>Confirm Order</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ─── Make Offer Modal ─── */}
      {isOfferModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOfferModalOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 border border-border/80 bg-card space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-foreground">Make an Offer</h3>
                <p className="text-[11px] text-text-muted">
                  Listed at <strong className="text-foreground font-mono">₹{product.price.toLocaleString('en-IN')}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOfferModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-surface border border-border/80 text-text-muted flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {offerSuccess ? (
              <div
                className="p-4 rounded-2xl border text-center space-y-1.5"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 30%, transparent)',
                }}
              >
                <CheckCircle2 className="w-7 h-7 text-primary mx-auto" />
                <p className="text-xs font-black text-foreground">Offer Submitted!</p>
                <p className="text-[11px] text-text-muted">The seller will review or counter your offer.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitOffer} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11.5px] font-bold text-foreground/80 block">Your Offer (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={product.price}
                    value={offeredAmount}
                    onChange={(e) => setOfferedAmount(e.target.value)}
                    placeholder="Enter your price..."
                    className="w-full h-11 px-3.5 rounded-xl border border-border/80 bg-surface text-sm font-mono font-bold text-foreground focus:outline-none focus:border-primary/60"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOfferModalOpen(false)}
                    className="h-10 px-4 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground/80 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-black cursor-pointer"
                  >
                    Send Offer
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ─── Enquiry Modal ─── */}
      {isEnquiryModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEnquiryModalOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 border border-border/80 bg-card space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-foreground">Ask Seller</h3>
                <p className="text-[11px] text-text-muted">Message {product.sellerName}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEnquiryModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-surface border border-border/80 text-text-muted flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {enquirySuccess ? (
              <div
                className="p-4 rounded-2xl border text-center space-y-1.5"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 30%, transparent)',
                }}
              >
                <CheckCircle2 className="w-7 h-7 text-primary mx-auto" />
                <p className="text-xs font-black text-foreground">Message Sent!</p>
                <p className="text-[11px] text-text-muted">The seller will respond via your notifications.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitEnquiry} className="space-y-3.5">
                <textarea
                  required
                  rows={3}
                  value={enquiryMessage}
                  onChange={(e) => setEnquiryMessage(e.target.value)}
                  placeholder="Is this still available? Can we meet at the court?"
                  className="w-full p-3 rounded-xl border border-border/80 bg-surface text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEnquiryModalOpen(false)}
                    className="h-10 px-4 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground/80 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-black cursor-pointer"
                  >
                    Send Message
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox (Light & Dark Theme Aware) */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-background/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsLightboxOpen(false);
          }}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-xl bg-card border border-border/80 hover:border-primary/50 hover:text-primary text-foreground shadow-md flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close fullscreen view"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative w-full max-w-4xl h-[76dvh] flex items-center justify-center">
            <img
              src={gallery[activeImageIdx] || product.primaryImage}
              alt={product.name}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-2xl shadow-lg"
            />

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((prev) => (prev === 0 ? gallery.length - 1 : prev - 1))}
                  className="absolute left-1 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-card border border-border/80 hover:border-primary/50 hover:text-primary text-foreground shadow-md flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((prev) => (prev === gallery.length - 1 ? 0 : prev + 1))}
                  className="absolute right-1 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-card border border-border/80 hover:border-primary/50 hover:text-primary text-foreground shadow-md flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Auth Modal for protected actions */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode="login"
      />
    </div>
  );
}
