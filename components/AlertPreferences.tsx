// components/AlertPreferences.tsx
/**
 * Per-user alert preferences UI.
 *
 * Gated to Orbital (Pro) and Constellation (Business) tiers via
 * `canUseFundingAlerts`. Persists directly to Firestore at
 * `users/{uid}/alert_prefs/main` so preferences save reliably without
 * requiring server-side Admin SDK credentials.
 */
import React, { useEffect, useState } from 'react';
import { Bell, Mail, MessageCircle, Smartphone, Loader2, CheckCircle2, AlertTriangle, Lock, Sparkles } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { User } from '../types';
import { canUseFundingAlerts } from '../utils/pricing';
import { showToast } from './FeedbackProvider';

interface AlertPreferencesProps {
  user: User | null;
  onUpgrade?: () => void;
}

interface Prefs {
  emailOptIn: boolean;
  whatsappOptIn: boolean;
  pushOptIn: boolean;
  whatsappNumber: string | null;
  email: string | null;
  digest: 'immediate' | 'daily';
}

const DEFAULTS: Prefs = {
  emailOptIn: true,
  whatsappOptIn: false,
  pushOptIn: true,
  whatsappNumber: null,
  email: null,
  digest: 'immediate',
};

const AlertPreferences: React.FC<AlertPreferencesProps> = ({ user, onUpgrade }) => {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission>('default');

  const hasAlertsAccess = canUseFundingAlerts(user?.subscriptionPlan);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPushPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchPrefs = async () => {
      if (!user || !hasAlertsAccess) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const prefRef = doc(db, 'users', user.id, 'alert_prefs', 'main');
        const snap = await getDoc(prefRef);
        const data = snap.exists() ? (snap.data() as Partial<Prefs>) : {};
        if (!cancelled) {
          setPrefs({
            ...DEFAULTS,
            ...data,
            email: data.email ?? user.email ?? null,
          });
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, `users/${user.id}/alert_prefs/main`);
        if (!cancelled) {
          setError('Could not load your alert preferences right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void fetchPrefs();
    return () => {
      cancelled = true;
    };
  }, [user, hasAlertsAccess]);

  const save = async (next: Prefs) => {
    if (!user || !hasAlertsAccess) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const cleanedEmail =
        next.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email.trim())
          ? next.email.trim().toLowerCase()
          : user.email || null;
      const digitsOnly = next.whatsappNumber ? next.whatsappNumber.replace(/[^\d]/g, '') : '';
      const cleanedWhatsapp = digitsOnly ? `+${digitsOnly}` : null;

      const payload: Prefs & { updated_at: string } = {
        emailOptIn: Boolean(next.emailOptIn),
        whatsappOptIn: Boolean(next.whatsappOptIn),
        pushOptIn: Boolean(next.pushOptIn),
        email: cleanedEmail,
        whatsappNumber: cleanedWhatsapp,
        digest: next.digest === 'daily' ? 'daily' : 'immediate',
        updated_at: new Date().toISOString(),
      };

      const prefRef = doc(db, 'users', user.id, 'alert_prefs', 'main');
      await setDoc(prefRef, payload, { merge: true });

      setPrefs({
        emailOptIn: payload.emailOptIn,
        whatsappOptIn: payload.whatsappOptIn,
        pushOptIn: payload.pushOptIn,
        email: payload.email,
        whatsappNumber: payload.whatsappNumber,
        digest: payload.digest,
      });
      setSaved(true);
      showToast('Alert preferences saved.', 'success');
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.id}/alert_prefs/main`);
      const msg = 'Could not save alert preferences. Please try again.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const requestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications are not supported on this device.', 'info');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      if (perm === 'granted') {
        new Notification('StacFund alerts enabled', {
          body: 'You will be notified when a new matching funding opportunity is published.',
          icon: '/icon.png',
        });
        showToast('Browser notifications enabled.', 'success');
      } else {
        showToast('Browser notification permission was not granted.', 'info');
      }
    } catch {
      showToast('Could not request notification permission.', 'error');
    }
  };

  if (!user) {
    return (
      <div className="glass-panel p-6 rounded-2xl text-sm text-gray-400">
        Sign in to manage your alert preferences.
      </div>
    );
  }

  if (!hasAlertsAccess) {
    return (
      <div className="glass-panel p-6 rounded-2xl border border-purple-500/25 bg-gradient-to-br from-purple-950/25 to-white/[0.02] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
              <Bell size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white">Multi-Channel Funding Alerts</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-400/30 text-[10px] font-bold uppercase tracking-wider text-purple-200">
                  <Lock size={10} /> Orbital &amp; Constellation
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1 max-w-xl leading-relaxed">
                Get instant Email, Browser Push, and WhatsApp alerts the moment a South African grant, loan, or tender matches your business profile.
              </p>
            </div>
          </div>

          {onUpgrade && (
            <button
              type="button"
              onClick={onUpgrade}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
            >
              <Sparkles size={14} /> Upgrade to Orbital
            </button>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="glass-panel p-6 rounded-2xl flex items-center gap-2 text-sm text-gray-400">
        <Loader2 size={16} className="animate-spin" /> Loading alert preferences…
      </div>
    );
  }

  return (
    <div className="glass-panel p-6 rounded-2xl space-y-5">
      <div className="flex items-center gap-2 mb-1">
        <Bell size={18} className="text-cyan-400" />
        <h3 className="text-base font-bold">Funding Alerts</h3>
        {saved && (
          <span className="ml-auto text-xs text-emerald-400 inline-flex items-center gap-1">
            <CheckCircle2 size={12} /> Saved
          </span>
        )}
      </div>
      <p className="text-xs text-gray-400 -mt-3 mb-3">
        Choose how StacFund should reach you when a new funding opportunity matches your profile.
      </p>

      {/* Email */}
      <div className="rounded-xl border border-white/10 p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.emailOptIn}
            onChange={(e) => void save({ ...prefs, emailOptIn: e.target.checked })}
            disabled={saving}
            className="mt-1 h-4 w-4 accent-cyan-500"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Mail size={14} className="text-cyan-400" /> Email alerts
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Sent directly to your preferred inbox. We never share your email address.
            </p>
            <input
              type="email"
              value={prefs.email ?? ''}
              onChange={(e) => setPrefs({ ...prefs, email: e.target.value })}
              onBlur={() => void save(prefs)}
              placeholder={user.email || 'you@example.com'}
              disabled={saving || !prefs.emailOptIn}
              className="mt-2 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm disabled:opacity-40"
            />
          </div>
        </label>
      </div>

      {/* WhatsApp */}
      <div className="rounded-xl border border-white/10 p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.whatsappOptIn}
            onChange={(e) => void save({ ...prefs, whatsappOptIn: e.target.checked })}
            disabled={saving}
            className="mt-1 h-4 w-4 accent-emerald-500"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 font-bold text-sm">
              <MessageCircle size={14} className="text-emerald-400" /> WhatsApp alerts
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Receive matched funding deadlines and calls on WhatsApp (South African international format).
            </p>
            <input
              type="tel"
              value={prefs.whatsappNumber ?? ''}
              onChange={(e) => setPrefs({ ...prefs, whatsappNumber: e.target.value })}
              onBlur={() => void save(prefs)}
              placeholder="+27 82 123 4567"
              disabled={saving || !prefs.whatsappOptIn}
              className="mt-2 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm disabled:opacity-40"
            />
          </div>
        </label>
      </div>

      {/* Push */}
      <div className="rounded-xl border border-white/10 p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.pushOptIn}
            onChange={(e) => void save({ ...prefs, pushOptIn: e.target.checked })}
            disabled={saving}
            className="mt-1 h-4 w-4 accent-purple-500"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Smartphone size={14} className="text-purple-400" /> Browser push notifications
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Instant desktop and mobile browser notifications when new matching grants go live.
            </p>
            {pushPermission !== 'granted' && prefs.pushOptIn && (
              <button
                type="button"
                onClick={() => void requestPushPermission()}
                className="mt-2 text-xs font-bold rounded-lg bg-purple-500 hover:bg-purple-400 text-white px-3 py-1.5"
              >
                Allow browser notifications
              </button>
            )}
            {pushPermission === 'granted' && prefs.pushOptIn && (
              <p className="text-xs text-emerald-400 mt-2 inline-flex items-center gap-1">
                <CheckCircle2 size={12} /> Browser notifications enabled
              </p>
            )}
          </div>
        </label>
      </div>

      {/* Digest mode */}
      <div className="rounded-xl border border-white/10 p-4">
        <div className="flex items-center gap-2 font-bold text-sm mb-2">
          <Bell size={14} className="text-amber-400" /> Frequency
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void save({ ...prefs, digest: 'immediate' })}
            disabled={saving}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              prefs.digest === 'immediate'
                ? 'bg-amber-500 text-black'
                : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'
            }`}
          >
            Immediate match alerts
          </button>
          <button
            type="button"
            onClick={() => void save({ ...prefs, digest: 'daily' })}
            disabled={saving}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              prefs.digest === 'daily'
                ? 'bg-amber-500 text-black'
                : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'
            }`}
          >
            Daily digest
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle size={14} /> {error}
        </div>
      )}
    </div>
  );
};

export default AlertPreferences;
