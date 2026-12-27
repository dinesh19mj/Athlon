'use client';

import React, { useState, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  Camera,
  CheckCircle2,
  Plus,
  Trash2,
  Sparkles,
  Loader2,
  MapPin,
  Check,
} from 'lucide-react';
import { MarketplaceApi, ProductCondition, SellerEligibility } from '@/lib/api/marketplace';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { compressImageFile, COMPRESSION_PRESETS } from '@/lib/utils/imageCompression';

const SPORTS = ['Badminton', 'Cricket', 'Football', 'Tennis', 'Pickleball', 'Basketball', 'Volleyball'];

const SPORT_CATEGORIES: Record<string, string[]> = {
  Badminton: ['Rackets', 'Court Shoes', 'Tour Kitbags', 'Shuttlecocks', 'Strings & Grips', 'Apparel'],
  Cricket: ['Cricket Bats', 'Pads & Gloves', 'Helmets', 'Spike Shoes', 'Kitbags', 'Balls'],
  Football: ['Football Boots', 'Match Balls', 'Goalkeeper Gear', 'Jerseys & Guards'],
  Tennis: ['Tennis Racquets', 'All-Court Shoes', 'Balls & Strings', 'Racquet Bags'],
  Pickleball: ['Paddles', 'Balls & Nets', 'Shoes & Covers'],
  Basketball: ['Basketball Shoes', 'Basketballs', 'Apparel & Sleeves'],
  Volleyball: ['Volleyballs', 'Court Shoes', 'Knee Pads', 'Nets & Gear'],
};

const CONDITIONS: { value: ProductCondition; label: string; hint: string }[] = [
  { value: 'NEW', label: 'New', hint: 'Unopened or unused with tags' },
  { value: 'LIKE_NEW', label: 'Like New', hint: 'Mint condition, minimal use' },
  { value: 'EXCELLENT', label: 'Excellent', hint: 'Light use, minor cosmetic marks' },
  { value: 'GOOD', label: 'Good', hint: 'Normal practice or tournament wear' },
  { value: 'FAIR', label: 'Fair', hint: 'Visible wear, fully playable' },
];

function CreateListingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sellerIdentity = searchParams.get('sellerIdentity') || 'PERSONAL';

  const userEmail = useAuthStore((state) => state.userEmail);
  const userId = useAuthStore((state) => state.userId);

  const [sport, setSport] = useState('Badminton');
  const [categoryName, setCategoryName] = useState('Rackets');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('EXCELLENT');
  const [sellingPrice, setSellingPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [description, setDescription] = useState('');
  const [reasonForSelling, setReasonForSelling] = useState('');
  const [location, setLocation] = useState('Thiruvananthapuram');
  const [pickupAvailable, setPickupAvailable] = useState(true);
  const [shippingAvailable, setShippingAvailable] = useState(true);
  const [invoiceAvailable, setInvoiceAvailable] = useState(false);
  const [warrantyAvailable, setWarrantyAvailable] = useState(false);
  const [images, setImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?q=80&w=800&auto=format&fit=crop',
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [eligibility, setEligibility] = useState<SellerEligibility | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    async function loadEligibility() {
      if (userId) {
        const el = await MarketplaceApi.getSellerEligibility(userId);
        setEligibility(el);
      }
    }
    loadEligibility();
  }, [userId]);

  const handleSportChange = (nextSport: string) => {
    setSport(nextSport);
    const cats = SPORT_CATEGORIES[nextSport];
    if (cats && cats.length > 0 && !cats.includes(categoryName)) {
      setCategoryName(cats[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImage(true);
    try {
      for (let i = 0; i < files.length; i++) {
        if (images.length + i < 5) {
          let fileToUpload = files[i];
          try {
            const compressed = await compressImageFile(fileToUpload, COMPRESSION_PRESETS.GENERAL);
            fileToUpload = compressed.file;
          } catch {
            // fallback to original
          }
          const url = await MarketplaceApi.uploadMedia(fileToUpload, 'products');
          setImages((prev) => (prev.length < 5 ? [...prev, url] : prev));
        }
      }
    } catch {
      alert('Could not upload image. Please try again.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !sellingPrice) return;
    setSubmitting(true);

    try {
      const isShop = sellerIdentity !== 'PERSONAL';
      const created = await MarketplaceApi.createProduct({
        name,
        brand: brand || 'Generic',
        model,
        sport,
        categoryId: sport.toLowerCase(),
        categoryName,
        price: Number(sellingPrice),
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        negotiable,
        condition,
        productType: isShop ? 'NEW' : 'USED',
        description,
        reasonForSelling,
        location,
        pickupAvailable,
        shippingAvailable,
        invoiceAvailable,
        warrantyAvailable,
        images,
        primaryImage: images[0],
        sellerType: isShop ? 'SHOP' : 'INDIVIDUAL',
        sellerUserId: userId || 'curr-user',
        sellerName: isShop ? 'ABC Sports' : (userEmail?.split('@')[0] || 'Dinesh'),
        sellerRoleBadge: isShop ? 'SPORTS SHOP' : 'ATHLON PLAYER',
        shopId: isShop ? sellerIdentity : undefined,
      });

      setSuccess(true);
      setTimeout(() => {
        router.push(`/market/product/${created.id}`);
      }, 1500);
    } catch {
      alert('Could not submit listing. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const commissionRate = eligibility?.commissionRatePercent ?? eligibility?.commissionRate ?? 5.0;
  const activeConditionHint = CONDITIONS.find((c) => c.value === condition)?.hint;
  const suggestedCategories = SPORT_CATEGORIES[sport] || [];
  const savingsPct =
    sellingPrice && originalPrice && Number(originalPrice) > Number(sellingPrice)
      ? Math.round(((Number(originalPrice) - Number(sellingPrice)) / Number(originalPrice)) * 100)
      : null;

  const inputClass =
    'w-full h-10.5 px-3.5 rounded-xl bg-surface border border-border/80 text-[13px] text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 transition-colors';

  return (
    <div className="w-full max-w-2xl mx-auto px-3.5 sm:px-6 pt-3 pb-28 sm:pb-16 space-y-4 animate-in fade-in duration-200">
      {/* ─── 1. Compact Header ─── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-card border border-border/80 text-foreground/80 hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-xs cursor-pointer"
            aria-label="Go back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-black text-foreground tracking-tight leading-tight">
              Create Listing
            </h1>
            <p className="text-[11px] text-text-muted leading-tight">
              List your gear on Athlon Store
            </p>
          </div>
        </div>

        {eligibility && (
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[10.5px] font-black shrink-0"
            style={{
              backgroundColor: 'var(--athlon-primary-soft)',
              borderColor: 'color-mix(in srgb, var(--athlon-primary) 28%, transparent)',
              color: 'var(--athlon-primary)',
            }}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{commissionRate}% fee</span>
          </span>
        )}
      </div>

      {success ? (
        <div className="p-8 text-center rounded-2xl border border-primary/30 bg-card space-y-3 shadow-xs animate-in zoom-in-95">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border"
            style={{
              backgroundColor: 'var(--athlon-primary-soft)',
              borderColor: 'color-mix(in srgb, var(--athlon-primary) 30%, transparent)',
              color: 'var(--athlon-primary)',
            }}
          >
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-base font-black text-foreground">Listing Published!</h2>
          <p className="text-xs text-text-muted max-w-xs mx-auto">
            Your sports equipment is now live on Athlon Store. Redirecting to your listing...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ─── 2. Photos Strip (Visual First) ─── */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-primary" />
                <h2 className="text-[11px] font-black uppercase tracking-wider text-text-muted">
                  Photos
                </h2>
              </div>
              <span className="text-[10.5px] font-mono font-bold text-text-muted">
                {images.length} / 5
              </span>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto hide-scrollbar pb-0.5">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                multiple
                className="hidden"
              />

              {images.length < 5 && (
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-border hover:border-primary/60 flex flex-col items-center justify-center gap-1 text-text-muted hover:text-primary transition-all active:scale-95 bg-surface/60 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {uploadingImage ? (
                    <Loader2 className="w-4.5 h-4.5 animate-spin text-primary" />
                  ) : (
                    <>
                      <Plus className="w-4.5 h-4.5" />
                      <span className="text-[10px] font-bold">Add</span>
                    </>
                  )}
                </button>
              )}

              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="relative w-20 h-20 rounded-xl overflow-hidden border border-border/80 shrink-0 group bg-surface"
                >
                  <img src={img} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 w-6 h-6 rounded-lg bg-black/70 text-white hover:bg-error flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  {idx === 0 && (
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase bg-primary text-primary-foreground leading-none">
                      Cover
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ─── 3. Sport & Category ─── */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3.5 shadow-xs">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-text-muted">
              Sport &amp; Category
            </h2>

            {/* Sport Pills */}
            <div className="space-y-1.5">
              <label className="text-[11.5px] font-bold text-foreground/80 block">Sport *</label>
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                {SPORTS.map((item) => {
                  const isSelected = sport === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleSportChange(item)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-all active:scale-95 shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-surface border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Input + Quick Picks */}
            <div className="space-y-1.5">
              <label className="text-[11.5px] font-bold text-foreground/80 block">Category *</label>
              <input
                type="text"
                required
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="e.g. Rackets, Shoes, Kitbag"
                className={inputClass}
              />
              {suggestedCategories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {suggestedCategories.map((cat) => {
                    const isSelected = categoryName === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryName(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-primary/40 text-primary'
                            : 'bg-surface border-border/70 text-text-muted hover:text-foreground'
                        }`}
                        style={
                          isSelected
                            ? { backgroundColor: 'var(--athlon-primary-soft)' }
                            : undefined
                        }
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ─── 4. Equipment Details ─── */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3.5 shadow-xs">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-text-muted">
              Equipment Details
            </h2>

            <div className="space-y-1">
              <label className="text-[11.5px] font-bold text-foreground/80 block">Product Title *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Yonex Astrox 100 ZZ (Kurenai)"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11.5px] font-bold text-foreground/80 block">Brand *</label>
                <input
                  type="text"
                  required
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Yonex, SG, Nike"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-bold text-foreground/80 block">Model / Spec</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="4UG5 Pro"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Condition Pills */}
            <div className="space-y-1.5">
              <label className="text-[11.5px] font-bold text-foreground/80 block">Condition *</label>
              <div className="flex flex-wrap gap-1.5">
                {CONDITIONS.map((item) => {
                  const isSelected = condition === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setCondition(item.value)}
                      className={`px-3 py-1.5 rounded-xl border text-[11.5px] font-bold transition-all active:scale-95 cursor-pointer ${
                        isSelected
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-surface border-border/80 text-foreground/75 hover:border-primary/40'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {activeConditionHint && (
                <p className="text-[10.5px] text-text-muted">{activeConditionHint}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] font-bold text-foreground/80 block">Description *</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="String tension, grip size, usage history, or any minor marks..."
                className="w-full p-3.5 rounded-xl bg-surface border border-border/80 text-[13px] text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 leading-relaxed transition-colors"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11.5px] font-bold text-foreground/80 block">
                Reason for Selling <span className="text-text-muted font-medium">(optional)</span>
              </label>
              <input
                type="text"
                value={reasonForSelling}
                onChange={(e) => setReasonForSelling(e.target.value)}
                placeholder="e.g. Upgrading racket / Wrong shoe size"
                className={inputClass}
              />
            </div>
          </div>

          {/* ─── 5. Pricing & Delivery ─── */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-black uppercase tracking-wider text-text-muted">
                Pricing &amp; Delivery
              </h2>
              {savingsPct !== null && (
                <span
                  className="text-[10px] font-black px-2 py-0.5 rounded-md"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  {savingsPct}% OFF MRP
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11.5px] font-bold text-foreground/80 block">Selling Price *</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-text-muted">
                    ₹
                  </span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="11500"
                    className={`${inputClass} pl-7 font-mono font-bold`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-bold text-foreground/80 block">Original MRP</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-text-muted">
                    ₹
                  </span>
                  <input
                    type="number"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="18500"
                    className={`${inputClass} pl-7 font-mono`}
                  />
                </div>
              </div>
            </div>

            {/* City / Location */}
            <div className="space-y-1">
              <label className="text-[11.5px] font-bold text-foreground/80 block">City / Location *</label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Thiruvananthapuram, Kerala"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            {/* Quick Option Chips */}
            <div className="space-y-1.5 pt-0.5">
              <span className="text-[11px] font-bold text-text-muted block">Listing Options</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Negotiable', active: negotiable, toggle: () => setNegotiable((v) => !v) },
                  { label: 'Local Pickup', active: pickupAvailable, toggle: () => setPickupAvailable((v) => !v) },
                  { label: 'Shipping', active: shippingAvailable, toggle: () => setShippingAvailable((v) => !v) },
                  { label: 'Invoice Available', active: invoiceAvailable, toggle: () => setInvoiceAvailable((v) => !v) },
                  { label: 'Under Warranty', active: warrantyAvailable, toggle: () => setWarrantyAvailable((v) => !v) },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={opt.toggle}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
                      opt.active
                        ? 'border-primary/40 text-primary'
                        : 'bg-surface border-border/70 text-text-muted hover:text-foreground'
                    }`}
                    style={
                      opt.active
                        ? { backgroundColor: 'var(--athlon-primary-soft)' }
                        : undefined
                    }
                  >
                    {opt.active && <Check className="w-3 h-3 shrink-0" />}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ─── 6. Submit CTA (Clear of MarketBottomNav) ─── */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
              style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publishing Listing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Publish Listing</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function CreateListingPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-2xl mx-auto p-8 text-center text-xs text-text-muted">
          Loading editor...
        </div>
      }
    >
      <CreateListingContent />
    </Suspense>
  );
}
