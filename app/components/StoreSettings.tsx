"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AtSign, RotateCcw, Save, Store, Check, Phone, Mail, MapPin, QrCode, Palette, Upload, Receipt, Bell, KeyRound, Volume2 } from 'lucide-react';
import {
  BRAND_ADDRESS,
  BRAND_EMAIL,
  BRAND_EN,
  BRAND_INSTAGRAM,
  BRAND_LOGO,
  BRAND_OWNER_NAME,
  BRAND_PHONE_DISPLAY,
  BRAND_SUBTITLE,
  DEFAULT_SHOP_PROFILE,
  toInstagramLink,
  applyShopProfile,
  setShopLogoDataUrl,
  profileFromSettings,
  DEFAULT_UPI_MESSAGE,
} from '@/lib/brand';
import { NAMED_COLOR_PRESETS, applyShopTheme, isValidHex, normalizeHex, shadeHex } from '@/lib/shopTheme';
import QRCode from 'qrcode';
import { buildPayPageLink, buildUpiLink, fillUpiMessage, isValidUpiId, newPaymentNote, siteBaseUrl } from '@/lib/upi';
import { fetchStoreSettings, saveStoreSettings, changePasscode } from '@/app/pos/actions';

type FormState = {
  logoUrl: string;
  ownerName: string;
  name: string;
  businessType: string;
  phone: string;
  shopContact: string;
  email: string;
  address: string;
  instagramId: string;
  cardColor: string;
  upiId: string;
  upiPayeeName: string;
  gpayNumber: string;
  upiMessage: string;
  upiQrMinutes: string;
  billGst: boolean;
  billTaxMode: 'exclusive' | 'inclusive';
  billGstRate: string;
  lowStockAlarm: boolean;
  lowStockSound: boolean;
  lowStockDefaultLimit: string;
  lowStockRepeatSeconds: string;
};

const toForm = (settings: any): FormState => ({
  logoUrl: settings?.logo_url || settings?.logoUrl || BRAND_LOGO,
  ownerName: settings?.owner_name || settings?.ownerName || DEFAULT_SHOP_PROFILE.ownerName,
  name: settings?.name || DEFAULT_SHOP_PROFILE.name,
  businessType: settings?.business_type || settings?.businessType || DEFAULT_SHOP_PROFILE.businessType,
  phone: settings?.phone || DEFAULT_SHOP_PROFILE.phone,
  shopContact: settings?.shop_contact || settings?.shopContact || DEFAULT_SHOP_PROFILE.shopContact,
  email: settings?.email || DEFAULT_SHOP_PROFILE.email,
  address: settings?.address || DEFAULT_SHOP_PROFILE.address,
  instagramId: settings?.instagram_id || settings?.instagramId || DEFAULT_SHOP_PROFILE.instagramId,
  cardColor: settings?.card_color || settings?.cardColor || '#111111',
  upiId: settings?.upi_id ?? DEFAULT_SHOP_PROFILE.upiId,
  upiPayeeName: settings?.upi_payee_name || settings?.name || DEFAULT_SHOP_PROFILE.name,
  gpayNumber: settings?.gpay_number || settings?.phone || DEFAULT_SHOP_PROFILE.gpayNumber,
  upiMessage: settings?.upi_message || DEFAULT_UPI_MESSAGE,
  upiQrMinutes: String(settings?.upi_qr_minutes ?? DEFAULT_SHOP_PROFILE.upiQrMinutes),
  billGst: Boolean(settings?.bill_default_gst ?? DEFAULT_SHOP_PROFILE.billGst),
  billTaxMode: settings?.bill_default_tax_mode === 'exclusive' ? 'exclusive' : 'inclusive',
  billGstRate: String(settings?.bill_default_gst_rate ?? DEFAULT_SHOP_PROFILE.billGstRate),
  lowStockAlarm: (settings?.low_stock_alarm ?? DEFAULT_SHOP_PROFILE.lowStockAlarm) !== false,
  lowStockSound: (settings?.low_stock_sound ?? DEFAULT_SHOP_PROFILE.lowStockSound) !== false,
  lowStockDefaultLimit: String(settings?.low_stock_default_limit ?? DEFAULT_SHOP_PROFILE.lowStockDefaultLimit),
  lowStockRepeatSeconds: String(settings?.low_stock_repeat_seconds ?? DEFAULT_SHOP_PROFILE.lowStockRepeatSeconds),
});

const digitsOf = (value: string) => value.replace(/\D/g, '');

const SectionTitle = ({ icon, title, hint }: { icon: React.ReactNode; title: string; hint?: string }) => (
  <div className="mb-4 flex items-start gap-2.5">
    <span className="mt-0.5 text-[#111111]">{icon}</span>
    <div>
      <h3 className="text-base sm:text-lg font-bold text-[#111111]">{title}</h3>
      {hint && <p className="text-xs font-medium text-gray-500">{hint}</p>}
    </div>
  </div>
);

const Field = ({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-800">{label}</span>
    {children}
    {error && <span className="mt-1 block text-xs font-bold text-red-600">{error}</span>}
  </label>
);

/** Counter-QR preview for a test amount of ₹100, refreshing like the billing screen does. */
function UpiQrPreview({ upiId, payee, gpay, minutes }: { upiId: string; payee: string; gpay: string; minutes: number }) {
  const lifetime = Math.min(60, Math.max(1, minutes || 5)) * 60;
  const valid = isValidUpiId(upiId);
  const [note, setNote] = useState(newPaymentNote);
  const [left, setLeft] = useState(lifetime);
  const [qr, setQr] = useState('');

  useEffect(() => { setLeft(lifetime); }, [lifetime]);
  useEffect(() => {
    const t = setInterval(() => {
      setLeft(l => {
        if (l <= 1) { setNote(newPaymentNote()); return lifetime; }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [lifetime]);

  useEffect(() => {
    if (!valid) { setQr(''); return; }
    let cancelled = false;
    QRCode.toDataURL(buildUpiLink({ upiId: upiId.trim(), payee, amount: 100, note }), { margin: 1, width: 360, errorCorrectionLevel: 'M' })
      .then(url => { if (!cancelled) setQr(url); })
      .catch(() => { if (!cancelled) setQr(''); });
    return () => { cancelled = true; };
  }, [valid, upiId, payee, note]);

  return (
    <div className="rounded-2xl border border-black/10 bg-[#F5EFE0] p-5">
      <div className="mx-auto w-fit rounded-2xl bg-white p-3 shadow-sm">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="UPI QR preview" className="h-44 w-44" />
        ) : (
          <div className="flex h-44 w-44 items-center justify-center px-4 text-center text-xs font-bold text-gray-400">
            Enter a valid UPI ID to see the QR
          </div>
        )}
      </div>
      <div className="mt-4 space-y-1.5 text-center text-xs text-gray-700">
        <p className="text-base font-black text-black">Scan to pay &#8377;100</p>
        <p>Ask the customer to scan this with any UPI app.</p>
        <p>New QR in <b className="text-black">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b> &middot; note <span className="font-mono text-[11px]">{note}</span></p>
        {valid && <p className="break-all">Pays to <b className="text-black">{upiId.trim()}</b></p>}
        {gpay.trim() && <p>Or the customer can pay to the GPay number <b className="text-black">{gpay.trim()}</b></p>}
        <p className="text-[11px] text-gray-500">Check your UPI app for the payment, then complete the bill.</p>
      </div>
    </div>
  );
}

interface StoreSettingsProps {
  productsCount?: number;
  categoriesList?: { name: string; count: number }[];
  /** Products currently at or below their low-stock limit (shown under the stock-alert settings) */
  lowStockNow?: { name: string; stock: number; limit: number }[];
}

export default function StoreSettings({ productsCount = 221, categoriesList = [], lowStockNow = [] }: StoreSettingsProps) {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(() => toForm(null));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Passcodes
  const [pcTarget, setPcTarget] = useState<'staff' | 'admin'>('staff');
  const [pcCurrent, setPcCurrent] = useState('');
  const [pcNew, setPcNew] = useState('');
  const [pcAgain, setPcAgain] = useState('');
  const [pcBusy, setPcBusy] = useState(false);
  const [pcMsg, setPcMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const pcClean = (v: string) => v.replace(/\s/g, '');
  const pcReady = pcCurrent.length > 0 && pcClean(pcNew).length >= 4 && pcNew === pcAgain;

  const handleChangePasscode = async () => {
    setPcMsg(null);
    if (pcClean(pcNew).length < 4 || /\s/.test(pcNew)) { setPcMsg({ type: 'error', text: 'New passcode needs at least 4 characters and no spaces.' }); return; }
    if (pcNew !== pcAgain) { setPcMsg({ type: 'error', text: 'The two new passcodes do not match.' }); return; }
    setPcBusy(true);
    try {
      const res = await changePasscode(pcTarget, pcNew, pcCurrent);
      if (res.success) {
        setPcMsg({ type: 'success', text: `${pcTarget === 'admin' ? 'Admin' : 'Staff'} passcode changed. People already signed in stay signed in.` });
        setPcCurrent(''); setPcNew(''); setPcAgain('');
      } else {
        setPcMsg({ type: 'error', text: res.error || 'Could not change the passcode.' });
      }
    } finally {
      setPcBusy(false);
    }
  };

  const testSound = () => {
    try {
      const a = new Audio('/alarm-buzzer.wav');
      void a.play();
      setTimeout(() => { a.pause(); }, 2500);
    } catch {
      // ignore audio failure
    }
  };
  // The colour currently saved; the live preview reverts to it if you leave without saving.
  const savedColorRef = useRef<string>('#111111');

  useEffect(() => {
    return () => { applyShopTheme(savedColorRef.current); };
  }, []);

  const handleLogoFile = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
      setFeedback({ type: 'error', message: 'Please choose a PNG or JPG image' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 512;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setForm(prev => ({ ...prev, logoUrl: canvas.toDataURL('image/png') }));
        setFeedback(null);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      try {
        const data = await fetchStoreSettings();
        if (isMounted) {
          if (data) {
            setSettings(data);
            setForm(toForm(data));
            savedColorRef.current = normalizeHex(data.card_color || '') || '#111111';
          }
        }
      } catch (err) {
        console.error('Failed to load store settings:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const instagramLink = useMemo(() => toInstagramLink(form.instagramId), [form.instagramId]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: undefined }));
    setFeedback(null);
  };

  const handleReset = () => {
    setForm(toForm(settings));
    setErrors({});
    setFeedback(null);
  };

  const validate = (): boolean => {
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (!form.ownerName.trim()) errs.ownerName = 'Full name is required';
    if (!form.name.trim()) errs.name = 'Shop name is required';

    const pDigits = digitsOf(form.phone);
    if (!pDigits) errs.phone = 'Phone number is required';
    else if (pDigits.length < 10 || pDigits.length > 15) errs.phone = 'Enter a valid 10-digit phone number';

    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      errs.email = 'Enter a valid email address';
    }

    if (!form.address.trim()) errs.address = 'Shop address is required';
    const qm = Number(form.upiQrMinutes);
    if (!Number.isInteger(qm) || qm < 1 || qm > 60) errs.upiQrMinutes = 'Enter 1 to 60 minutes';
    const gr = Number(form.billGstRate);
    if (!Number.isFinite(gr) || gr < 0 || gr > 100) errs.billGstRate = 'Enter a rate from 0 to 100';
    const dl = Number(form.lowStockDefaultLimit);
    if (!Number.isInteger(dl) || dl < 0 || dl > 100000) errs.lowStockDefaultLimit = 'Enter 0 or a whole number';
    const rs = Number(form.lowStockRepeatSeconds);
    if (!Number.isInteger(rs) || rs < 2 || rs > 60) errs.lowStockRepeatSeconds = 'Enter 2 to 60 seconds';
    if (!isValidHex(form.cardColor)) errs.cardColor = 'Enter a valid colour, e.g. #111111';

    if (form.upiId.trim() && !isValidUpiId(form.upiId)) errs.upiId = 'Enter a valid UPI ID, e.g. 9361684963@okaxis';
    const gDigits = digitsOf(form.gpayNumber);
    if (gDigits && (gDigits.length < 10 || gDigits.length > 15)) errs.gpayNumber = 'Enter a valid 10-digit number';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      setFeedback({ type: 'error', message: 'Please fix the highlighted fields' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const res = await saveStoreSettings({
        name: form.name,
        ownerName: form.ownerName,
        businessType: form.businessType,
        phone: form.phone,
        shopContact: form.shopContact,
        email: form.email,
        address: form.address,
        instagramId: form.instagramId,
        logoUrl: form.logoUrl || BRAND_LOGO,
        cardColor: normalizeHex(form.cardColor) || '#111111',
        upiId: form.upiId,
        upiPayeeName: form.upiPayeeName,
        gpayNumber: form.gpayNumber,
        upiMessage: form.upiMessage,
        upiQrMinutes: Number(form.upiQrMinutes) || 5,
        billGst: form.billGst,
        billTaxMode: form.billTaxMode,
        billGstRate: Number(form.billGstRate) || 0,
        lowStockAlarm: form.lowStockAlarm,
        lowStockSound: form.lowStockSound,
        lowStockDefaultLimit: Number(form.lowStockDefaultLimit) || 0,
        lowStockRepeatSeconds: Number(form.lowStockRepeatSeconds) || 5,
      });

      if (res.success) {
        applyShopProfile(profileFromSettings({ ...form, logoUrl: form.logoUrl || BRAND_LOGO }));
        setShopLogoDataUrl(form.logoUrl && form.logoUrl.startsWith('data:') ? form.logoUrl : null);
        savedColorRef.current = normalizeHex(form.cardColor) || '#111111';
        applyShopTheme(form.cardColor);
        setFeedback({ type: 'success', message: 'Store profile saved successfully!' });
        setTimeout(() => setFeedback(null), 4000);
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to save store settings' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Error saving settings' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2.5 text-[26px] font-black text-[#111111] tracking-tight leading-tight">
            <span className="w-1.5 h-7 rounded-full bg-shop flex-shrink-0 inline-block" />
            <span>Store Settings</span>
          </h2>
          <p className="text-sm font-medium text-gray-600 leading-snug">
            Shop profile used across invoices, receipts, and the app header.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            <RotateCcw size={14} />
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 rounded-full bg-shop px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:brightness-95 active:scale-95 disabled:opacity-50"
          >
            <Save size={14} />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? <Check size={18} /> : null}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
        {/* SHOP PROFILE */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <SectionTitle icon={<Store size={18} />} title="Shop Profile" hint="Brand emblem, owner, and business title" />
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-3.5 bg-gray-50/80 rounded-2xl border border-gray-100">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F5EFE0] ring-1 ring-[#B8893E]/40 shadow-sm">
                <img src={form.logoUrl || BRAND_LOGO} alt="Company logo" className="block h-full w-full object-contain p-1.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900">Company Logo</p>
                <p className="text-xs font-medium text-gray-500">
                  Shown on the app, receipts, invoices, coupons and payment pages. PNG or JPG; resized automatically.
                </p>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => { handleLogoFile(e.target.files?.[0]); e.target.value = ''; }} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-shop px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
                >
                  <Upload size={13} /> Upload logo
                </button>
              </div>
            </div>

            <Field label="Full Name / Proprietor" error={errors.ownerName}>
              <input className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.ownerName} onChange={e => set('ownerName', e.target.value)} placeholder="Owner full name" />
            </Field>
            <Field label="Shop Name" error={errors.name}>
              <input className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Hidden Label" />
            </Field>
            <Field label="Business Type / Tagline">
              <input className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.businessType} onChange={e => set('businessType', e.target.value)} placeholder="Style Beyond Labels" />
            </Field>
          </div>
        </div>
        {/* SHOP ADDRESS */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <SectionTitle icon={<MapPin size={18} />} title="Shop Address" hint="Printed on invoices, receipts, coupons and WhatsApp messages" />
          <Field label="Shop Address" error={errors.address}>
            <textarea rows={3} className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25 resize-y" value={form.address} onChange={e => set('address', e.target.value)} placeholder="No 14 Rajiv Gandhi Nagar, Mel Ayanambakkam, Chennai - 95" />
          </Field>
        </div>
        {/* BILLING DEFAULTS */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm flex-1">
          <SectionTitle icon={<Receipt size={18} />} title="Billing defaults" hint="Every new bill starts with these. Staff can still change them on a single bill." />
          <div className="space-y-5">
            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-800">Bill type</span>
              <div className="flex gap-2 rounded-2xl border border-gray-200 bg-white p-1">
                <button type="button" onClick={() => set('billGst', false)}
                  className={`flex-1 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${!form.billGst ? 'bg-shop text-white shadow' : 'text-black hover:bg-gray-50'}`}>Non-GST bill</button>
                <button type="button" onClick={() => set('billGst', true)}
                  className={`flex-1 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${form.billGst ? 'bg-shop text-white shadow' : 'text-black hover:bg-gray-50'}`}>GST invoice</button>
              </div>
            </div>
            <div className={form.billGst ? '' : 'opacity-50'}>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-800">GST is</span>
              <div className="flex gap-2 rounded-2xl border border-gray-200 bg-white p-1">
                <button type="button" onClick={() => set('billTaxMode', 'exclusive')}
                  className={`flex-1 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${form.billTaxMode === 'exclusive' ? 'bg-shop text-white shadow' : 'text-black hover:bg-gray-50'}`}>Exclusive (+GST)</button>
                <button type="button" onClick={() => set('billTaxMode', 'inclusive')}
                  className={`flex-1 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${form.billTaxMode === 'inclusive' ? 'bg-shop text-white shadow' : 'text-black hover:bg-gray-50'}`}>Inclusive (tax incl.)</button>
              </div>
            </div>
            <div className={form.billGst ? '' : 'opacity-50'}>
              <Field label="GST rate (%)" error={errors.billGstRate}>
                <input type="number" min={0} max={100} step="0.01" className="w-32 rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.billGstRate} onChange={e => set('billGstRate', e.target.value)} onWheel={e => e.currentTarget.blur()} />
                <span className="mt-1.5 block text-xs font-medium text-gray-500">Split equally into CGST and SGST on the bill.</span>
              </Field>
            </div>
            <p className="rounded-xl bg-gray-50 px-3.5 py-2.5 text-xs font-medium text-gray-600">
              {form.billGst
                ? `Every new bill will be a GST invoice at ${Number(form.billGstRate) || 0}%, ${form.billTaxMode === 'exclusive' ? 'with GST added on top' : 'with GST included in the price'}.`
                : 'New bills start as non-GST bills. Staff can switch a single bill to GST at billing.'}
            </p>
          </div>
        </div>
        </div>
        <div className="flex flex-col gap-5">
        {/* CONTACT DETAILS */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <SectionTitle icon={<Phone size={18} />} title="Contact Details" hint="Phone, email and Instagram shown on bills and messages" />
          <div className="space-y-4">
            <Field label="Primary Phone Number" error={errors.phone}>
              <input type="tel" className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="93616 84963" />
            </Field>
            <Field label="Secondary / Shop Contact Number">
              <input type="tel" className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.shopContact} onChange={e => set('shopContact', e.target.value)} placeholder="+91 73391 84963" />
            </Field>
            <Field label="Email Address" error={errors.email}>
              <input type="email" className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.email} onChange={e => set('email', e.target.value)} placeholder="sureraina03@gmail.com" />
            </Field>
            <Field label="Instagram ID">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"><AtSign size={16} /></span>
                <input className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25 pl-9" value={form.instagramId} onChange={e => set('instagramId', e.target.value)} placeholder="hidde_nlabel" />
              </div>
            </Field>
            {form.instagramId.trim() && (
              <a href={instagramLink} target="_blank" rel="noreferrer" className="inline-block text-xs font-bold text-shop hover:underline break-all">
                Visit Instagram Profile: {instagramLink}
              </a>
            )}
          </div>
        </div>
        {/* INVENTORY STOCK ALERT */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm flex-1 flex flex-col">
          <SectionTitle icon={<Bell size={18} />} title="Inventory stock alert" hint="Each product's limit is its “Low Stock Alert” number in Inventory. Products without one never alert." />
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-[#FAFAF7] p-4">
              <div>
                <p className="text-sm font-bold text-gray-900">Low-stock alarm</p>
                <p className="text-xs font-medium text-gray-500">A pop-up on every screen when a product is at or below its alert limit. Acknowledging it keeps it quiet until another product runs low. Also shows the alert banner in Inventory.</p>
              </div>
                <button type="button" role="switch" aria-checked={form.lowStockAlarm} onClick={() => set('lowStockAlarm', !form.lowStockAlarm)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${form.lowStockAlarm ? 'bg-shop' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${form.lowStockAlarm ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
            </div>
            <div className={`flex items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-[#FAFAF7] p-4 ${form.lowStockAlarm ? '' : 'opacity-50'}`}>
              <div>
                <p className="text-sm font-bold text-gray-900">Alarm sound</p>
                <p className="text-xs font-medium text-gray-500">Beeps every few seconds until someone acknowledges the alarm.</p>
              </div>
                <button type="button" role="switch" aria-checked={form.lowStockSound} onClick={() => set('lowStockSound', !form.lowStockSound)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${form.lowStockSound ? 'bg-shop' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${form.lowStockSound ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
            </div>
            <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${form.lowStockAlarm ? '' : 'opacity-50'}`}>
              <Field label="Default low-stock limit" error={errors.lowStockDefaultLimit}>
                <input type="number" min={0} step={1} className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.lowStockDefaultLimit} onChange={e => set('lowStockDefaultLimit', e.target.value)} onWheel={e => e.currentTarget.blur()} />
                <span className="mt-1.5 block text-xs font-medium text-gray-500">Used for products with no limit of their own. 0 = only products with their own limit alert.</span>
              </Field>
              <Field label="Alarm beeps every (seconds)" error={errors.lowStockRepeatSeconds}>
                <input type="number" min={2} max={60} step={1} className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.lowStockRepeatSeconds} onChange={e => set('lowStockRepeatSeconds', e.target.value)} onWheel={e => e.currentTarget.blur()} />
                <span className="mt-1.5 block text-xs font-medium text-gray-500">2 to 60 seconds between beeps while the alarm is showing.</span>
              </Field>
            </div>
            <button type="button" onClick={testSound} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-gray-900 hover:bg-gray-50 cursor-pointer">
              <Volume2 size={14} /> Test sound
            </button>
            <div className="mt-auto rounded-2xl border border-gray-100 bg-[#FAFAF7] p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Right now</p>
              {lowStockNow.length === 0 ? (
                <p className="mt-1 text-sm font-bold text-emerald-700">Stock is healthy. No product is at or below its limit.</p>
              ) : (
                <>
                  <p className="mt-1 text-sm font-bold text-amber-800">{lowStockNow.length} product{lowStockNow.length === 1 ? '' : 's'} at or below the limit</p>
                  <ul className="mt-2 space-y-1">
                    {lowStockNow.slice(0, 6).map((p, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 text-xs font-semibold text-gray-700">
                        <span className="truncate">{p.name}</span>
                        <span className={p.stock <= 0 ? 'font-black text-red-600' : 'font-black text-amber-700'}>{p.stock} / {p.limit}</span>
                      </li>
                    ))}
                  </ul>
                  {lowStockNow.length > 6 && <p className="mt-1.5 text-[11px] font-bold text-gray-500">+{lowStockNow.length - 6} more in Inventory</p>}
                </>
              )}
            </div>
          </div>
        </div>
        </div>
        {/* PREFERRED COLOUR THEME */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <SectionTitle icon={<Palette size={18} />} title="Preferred Colour Theme" hint="Buttons, sidebar, headers and highlights across the app, coupons and payment pages" />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-2.5">
                {NAMED_COLOR_PRESETS.map(c => {
                  const active = normalizeHex(form.cardColor) === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => { set('cardColor', c.hex); applyShopTheme(c.hex); }}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        active ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-800 hover:border-gray-400'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full border border-white/40 shadow-sm" style={{ backgroundColor: c.hex }} />
                      {c.name}
                      {active && <Check size={13} />}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-800">Custom colour</span>
                <input
                  type="color"
                  value={normalizeHex(form.cardColor) || '#111111'}
                  onChange={e => { set('cardColor', e.target.value); applyShopTheme(e.target.value); }}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-gray-200 bg-white p-1"
                  aria-label="Pick a custom colour"
                />
                <input
                  className="w-28 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-mono font-medium text-black outline-none focus:border-shop"
                  value={form.cardColor}
                  onChange={e => { set('cardColor', e.target.value); if (isValidHex(e.target.value)) applyShopTheme(e.target.value); }}
                  placeholder="#111111"
                />
              </div>
              {errors.cardColor && <span className="mt-2 block text-xs font-bold text-red-600">{errors.cardColor}</span>}
              <p className="mt-3 text-[11px] font-medium text-gray-500">
                The app previews the colour as you pick it. Click <b>Save Settings</b> to keep it; leaving without saving goes back to the saved colour.
              </p>
            </div>

            {/* Live preview */}
            {(() => {
              const base = normalizeHex(form.cardColor) || '#111111';
              const swatches = [base, shadeHex(base, 0.25), shadeHex(base, 0.5), shadeHex(base, -0.92), shadeHex(base, -0.85)];
              return (
                <div className="w-full lg:w-72 shrink-0 overflow-hidden rounded-2xl border border-gray-200 shadow-md">
                  <div className="px-4 py-3.5 font-serif text-lg font-semibold text-white" style={{ background: `linear-gradient(90deg, ${base}, ${shadeHex(base, 0.45)})` }}>
                    {form.name || 'Hidden Label'}
                  </div>
                  <div className="space-y-3 p-4" style={{ backgroundColor: shadeHex(base, -0.94) }}>
                    <div className="flex gap-2">
                      {swatches.map((c, i) => (
                        <span key={i} className="h-9 flex-1 rounded-lg border border-black/5" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                    <div className="rounded-lg py-2.5 text-center text-xs font-bold text-white" style={{ backgroundColor: base }}>Primary button</div>
                    <div className="rounded-lg px-3 py-2.5 text-xs font-bold" style={{ backgroundColor: shadeHex(base, -0.88), color: base }}>
                      Highlight &middot; &#8377;2,500
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
        {/* PASSCODES */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <SectionTitle icon={<KeyRound size={18} />} title="Passcodes" hint="Change the passcode that admin or staff use to sign in. You confirm with the current admin passcode. People already signed in stay signed in." />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4">
              <div>
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-800">Change the passcode for</span>
                <div className="flex gap-2">
                <button type="button" onClick={() => setPcTarget('staff')}
                  className={`flex-1 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${pcTarget === 'staff' ? 'border border-shop bg-shop/10 text-shop' : 'border border-gray-200 text-black hover:bg-gray-50'}`}>Staff (billing only)</button>
                <button type="button" onClick={() => setPcTarget('admin')}
                  className={`flex-1 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${pcTarget === 'admin' ? 'border border-shop bg-shop/10 text-shop' : 'border border-gray-200 text-black hover:bg-gray-50'}`}>Admin (full access)</button>
                </div>
              </div>
              <Field label="Current admin passcode *">
                <input type="password" autoComplete="new-password" className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={pcCurrent} onChange={e => setPcCurrent(e.target.value)} />
              </Field>
            </div>
            <div className="space-y-4">
              <Field label={`New ${pcTarget} passcode *`}>
                <input type="password" autoComplete="new-password" className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={pcNew} onChange={e => setPcNew(e.target.value)} />
                <span className="mt-1.5 block text-xs font-medium text-gray-500">At least 4 characters, no spaces.</span>
              </Field>
              <Field label="Type it again *">
                <input type="password" autoComplete="new-password" className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={pcAgain} onChange={e => setPcAgain(e.target.value)} />
              </Field>
            </div>
            <div className="flex flex-col justify-between gap-4">
              <div className="rounded-2xl border border-gray-100 bg-[#FAFAF7] p-4 text-xs font-medium text-gray-600">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">Who can open what</p>
                <p><b className="text-gray-900">Staff</b> opens billing, advance orders, order history, measurements, attendance and work allocation.</p>
                <p className="mt-1"><b className="text-gray-900">Admin</b> also opens outstanding credits, analytics, inventory, expenses, coupons, birthdays and settings.</p>
              </div>
              <button
                type="button"
                onClick={handleChangePasscode}
                disabled={!pcReady || pcBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-shop px-5 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:bg-gray-400 cursor-pointer"
              >
                <KeyRound size={14} /> {pcBusy ? 'Changing...' : `Change ${pcTarget} passcode`}
              </button>
              {pcMsg && (
                <p className={`mt-3 text-xs font-bold ${pcMsg.type === 'success' ? 'text-emerald-700' : 'text-red-600'}`}>{pcMsg.text}</p>
              )}
            </div>
          </div>
        </div>
        {/* UPI PAYMENTS */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <SectionTitle icon={<QrCode size={18} />} title="UPI payments" hint="Used for the billing QR code and the WhatsApp payment link" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="space-y-5">
            <Field label="UPI ID" error={errors.upiId}>
              <input className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.upiId} onChange={e => set('upiId', e.target.value.trim())} placeholder="e.g. yourname@okaxis" autoCapitalize="none" spellCheck={false} />
              <span className="mt-1.5 block text-xs font-medium text-gray-500">Where customers&apos; payments arrive. Leave empty to switch UPI QR and payment links off.</span>
            </Field>
            <Field label="Payee Name">
              <input className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.upiPayeeName} onChange={e => set('upiPayeeName', e.target.value)} placeholder={form.name || 'Hidden Label'} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="GPay Number (optional)" error={errors.gpayNumber}>
                <input type="tel" className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.gpayNumber} onChange={e => set('gpayNumber', e.target.value)} placeholder="93616 84963" />
              </Field>
              <Field label="QR renews every (minutes)" error={errors.upiQrMinutes}>
                <input type="number" min={1} max={60} className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.upiQrMinutes} onChange={e => set('upiQrMinutes', e.target.value)} onWheel={e => e.currentTarget.blur()} />
              </Field>
            </div>
              <div className="border-t border-gray-200 pt-5">
                <Field label="WhatsApp Payment Message">
                  <textarea rows={9} className="w-full rounded-xl border border-gray-200 bg-[#F5EFE0]/70 px-4 py-3 text-sm font-medium text-black outline-none transition-colors focus:border-shop focus:ring-2 focus:ring-shop/25" value={form.upiMessage} onChange={e => set('upiMessage', e.target.value)} />
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-gray-500">
                    <span>Use <b>{'{name}'}</b>, <b>{'{amount}'}</b>, <b>{'{shop}'}</b>, <b>{'{link}'}</b>, <b>{'{upi}'}</b>, <b>{'{gpay}'}</b>, <b>{'{bill}'}</b>.</span>
                    <button type="button" onClick={() => set('upiMessage', DEFAULT_UPI_MESSAGE)} className="font-bold text-shop hover:underline cursor-pointer">Reset to default</button>
                  </span>
                </Field>
              </div>
            </div>
            <div className="space-y-5">
            <div>
              <p className="text-sm font-bold text-gray-900">Preview</p>
              <p className="mb-3 text-xs font-medium text-gray-500">How the counter QR will look at billing (a test amount of &#8377;100).</p>
              <UpiQrPreview upiId={form.upiId} payee={form.upiPayeeName.trim() || form.name} gpay={form.gpayNumber} minutes={Number(form.upiQrMinutes)} />
            </div>
              <div className="border-t border-gray-200 pt-5">
              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-800">Message Preview</span>
                <div className="whitespace-pre-wrap break-words rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-gray-900">
                  {fillUpiMessage(form.upiMessage, {
                    name: 'Priya',
                    amount: 2500,
                    shop: form.name,
                    upiId: form.upiId,
                    gpayNumber: form.gpayNumber,
                    link: form.upiId.trim() && isValidUpiId(form.upiId)
                      ? buildPayPageLink(siteBaseUrl() || 'https://your-site', { amount: 2500, name: 'Priya', note: 'P05W8CVE0' })
                      : '(add your UPI ID)',
                    bill: 'INV-0001',
                  })}
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
