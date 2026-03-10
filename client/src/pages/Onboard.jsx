import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['barber', 'hair', 'nails', 'skincare', 'massage', 'spa'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_AVAIL = DAYS.map((_, i) => ({
  day_of_week: i,
  start_time: '09:00',
  end_time: '19:00',
  enabled: i >= 1 && i <= 6, // Mon–Sat
}));

export default function Onboard() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Profile
  const [profile, setProfile] = useState({ name: '', category: 'barber', address: '', phone: '', description: '' });

  // Step 2: Services
  const [services, setServices] = useState([{ name: '', price: '', duration_minutes: '30' }]);

  // Step 3: Availability
  const [avail, setAvail] = useState(DEFAULT_AVAIL);

  // ── Handlers ──────────────────────────────────────────────────────────────

  async function handleStep1(e) {
    e.preventDefault();
    if (!profile.name || !profile.category) return setError('Name and category required');
    setError('');
    setStep(2);
  }

  function addService() {
    setServices(s => [...s, { name: '', price: '', duration_minutes: '30' }]);
  }
  function removeService(i) {
    setServices(s => s.filter((_, idx) => idx !== i));
  }
  function updateService(i, field, val) {
    setServices(s => s.map((svc, idx) => idx === i ? { ...svc, [field]: val } : svc));
  }

  function updateAvail(i, field, val) {
    setAvail(a => a.map((row, idx) => idx === i ? { ...row, [field]: val } : row));
  }

  async function handleFinish() {
    setSaving(true);
    setError('');
    try {
      // 1. Create provider
      const provRes = await fetch('/api/providers', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      const provData = await provRes.json();
      if (!provRes.ok) throw new Error(provData.error || 'Failed to create provider');
      const providerId = provData.providerId;

      // 2. Add services
      for (const svc of services.filter(s => s.name && s.price)) {
        await fetch(`/api/providers/${providerId}/services`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...svc, price: parseFloat(svc.price), duration_minutes: parseInt(svc.duration_minutes) }),
        });
      }

      // 3. Set availability
      await fetch(`/api/providers/${providerId}/availability`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(avail),
      });

      await refreshUser();
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8">
        {['Profile', 'Services', 'Availability'].map((label, i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${step > i + 1 ? 'bg-green-500 text-white' : step === i + 1 ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
              {step > i + 1 ? '✓' : i + 1}
            </div>
            <span className={`text-sm font-medium ${step === i + 1 ? 'text-sky-600' : 'text-slate-400'}`}>{label}</span>
            {i < 2 && <div className="h-px flex-1 bg-slate-200" />}
          </div>
        ))}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">{error}</div>}

      {/* Step 1: Profile */}
      {step === 1 && (
        <form onSubmit={handleStep1} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
          <h2 className="text-xl font-bold text-slate-800 mb-2">Your Business Profile</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Business Name *</label>
            <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" placeholder="e.g. Jae's Barbershop" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
            <select value={profile.category} onChange={e => setProfile(p => ({ ...p, category: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 capitalize">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <input value={profile.address} onChange={e => setProfile(p => ({ ...p, address: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" placeholder="123 Main St, Jersey City, NJ 07306" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
            <input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" placeholder="(201) 555-0000" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea value={profile.description} onChange={e => setProfile(p => ({ ...p, description: e.target.value }))}
              rows={3} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" placeholder="Tell customers about your business..." />
          </div>
          <button type="submit" className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 rounded-xl transition-colors">Next: Add Services →</button>
        </form>
      )}

      {/* Step 2: Services */}
      {step === 2 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Your Services</h2>
          <div className="space-y-3 mb-4">
            {services.map((svc, i) => (
              <div key={i} className="flex gap-2 items-start">
                <input value={svc.name} onChange={e => updateService(i, 'name', e.target.value)}
                  placeholder="Service name" className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
                <input value={svc.price} onChange={e => updateService(i, 'price', e.target.value)}
                  placeholder="$" type="number" className="w-20 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
                <select value={svc.duration_minutes} onChange={e => updateService(i, 'duration_minutes', e.target.value)}
                  className="w-24 border border-slate-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400">
                  {[15,20,30,45,60,75,90,120].map(m => <option key={m} value={m}>{m} min</option>)}
                </select>
                {services.length > 1 && (
                  <button onClick={() => removeService(i)} className="text-red-400 hover:text-red-600 text-lg leading-none mt-1.5">×</button>
                )}
              </div>
            ))}
          </div>
          <button onClick={addService} className="text-sky-600 hover:text-sky-700 text-sm font-semibold mb-6">+ Add another service</button>
          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="flex-1 border border-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl hover:bg-slate-50 transition-colors">← Back</button>
            <button onClick={() => setStep(3)} className="flex-1 bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 rounded-xl transition-colors">Next: Set Hours →</button>
          </div>
        </div>
      )}

      {/* Step 3: Availability */}
      {step === 3 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Your Weekly Hours</h2>
          <div className="space-y-3 mb-6">
            {avail.map((row, i) => (
              <div key={i} className="flex items-center gap-3">
                <label className="flex items-center gap-2 w-32 cursor-pointer">
                  <input type="checkbox" checked={row.enabled} onChange={e => updateAvail(i, 'enabled', e.target.checked)}
                    className="rounded border-slate-300 text-sky-600" />
                  <span className="text-sm font-medium text-slate-700">{DAYS[i]}</span>
                </label>
                {row.enabled ? (
                  <>
                    <input type="time" value={row.start_time} onChange={e => updateAvail(i, 'start_time', e.target.value)}
                      className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
                    <span className="text-slate-400 text-sm">to</span>
                    <input type="time" value={row.end_time} onChange={e => updateAvail(i, 'end_time', e.target.value)}
                      className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
                  </>
                ) : (
                  <span className="text-slate-400 text-sm">Closed</span>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep(2)} className="flex-1 border border-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl hover:bg-slate-50 transition-colors">← Back</button>
            <button onClick={handleFinish} disabled={saving}
              className="flex-1 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition-colors">
              {saving ? 'Saving...' : 'Launch My Profile 🚀'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
