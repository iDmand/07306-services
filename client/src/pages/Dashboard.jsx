import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const STATUS_COLORS = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600',
};

// ── Sub-components ────────────────────────────────────────────────────────────

function BookingsTab({ providerId }) {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    fetch('/api/bookings', { credentials: 'include' })
      .then(r => r.json())
      .then(setBookings);
  }, []);

  function updateStatus(id, status) {
    fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).then(() => setBookings(b => b.map(bk => bk.id === id ? { ...bk, status } : bk)));
  }

  const upcoming = bookings.filter(b => b.status !== 'cancelled' && b.date >= new Date().toISOString().split('T')[0]);
  const past = bookings.filter(b => b.status === 'cancelled' || b.date < new Date().toISOString().split('T')[0]);

  function BookingRow({ b }) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 border border-slate-100 rounded-xl">
        <div>
          <p className="font-semibold text-slate-800">{b.customer_name}</p>
          <p className="text-sm text-slate-500">{b.service_name} · {b.date} at {b.start_time}</p>
          <p className="text-sm text-slate-400">{b.customer_email}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${STATUS_COLORS[b.status] || 'bg-slate-100 text-slate-600'}`}>{b.status}</span>
          <span className="font-bold text-slate-800">${b.price}</span>
          {b.status === 'pending' && (
            <>
              <button onClick={() => updateStatus(b.id, 'confirmed')} className="text-xs bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-lg transition-colors">Confirm</button>
              <button onClick={() => updateStatus(b.id, 'cancelled')} className="text-xs bg-red-400 hover:bg-red-500 text-white px-3 py-1 rounded-lg transition-colors">Cancel</button>
            </>
          )}
          {b.status === 'confirmed' && (
            <button onClick={() => updateStatus(b.id, 'cancelled')} className="text-xs bg-red-400 hover:bg-red-500 text-white px-3 py-1 rounded-lg transition-colors">Cancel</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-bold text-slate-700 mb-3">Upcoming ({upcoming.length})</h3>
        {upcoming.length === 0 ? <p className="text-slate-400 text-sm">No upcoming bookings.</p> :
          <div className="space-y-2">{upcoming.map(b => <BookingRow key={b.id} b={b} />)}</div>}
      </div>
      {past.length > 0 && (
        <div>
          <h3 className="text-base font-bold text-slate-700 mb-3">Past / Cancelled</h3>
          <div className="space-y-2 opacity-60">{past.map(b => <BookingRow key={b.id} b={b} />)}</div>
        </div>
      )}
    </div>
  );
}

function ServicesTab({ providerId }) {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({ name: '', price: '', duration_minutes: '30' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/providers/${providerId}/services`, { credentials: 'include' })
      .then(r => r.json()).then(setServices);
  }, [providerId]);

  async function addService(e) {
    e.preventDefault();
    setSaving(true);
    await fetch(`/api/providers/${providerId}/services`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, price: parseFloat(form.price), duration_minutes: parseInt(form.duration_minutes) }),
    }).then(r => r.json()).then(data => {
      setServices(s => [...s, { ...form, id: data.id, price: parseFloat(form.price), duration_minutes: parseInt(form.duration_minutes), is_active: 1 }]);
      setForm({ name: '', price: '', duration_minutes: '30' });
    });
    setSaving(false);
  }

  async function deleteService(id) {
    await fetch(`/api/providers/${providerId}/services/${id}`, { method: 'DELETE', credentials: 'include' });
    setServices(s => s.filter(svc => svc.id !== id));
  }

  return (
    <div className="space-y-4">
      <form onSubmit={addService} className="flex gap-2 items-end flex-wrap">
        <div className="flex-1 min-w-32">
          <label className="block text-xs font-medium text-slate-600 mb-1">Service name</label>
          <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" placeholder="e.g. Haircut" />
        </div>
        <div className="w-24">
          <label className="block text-xs font-medium text-slate-600 mb-1">Price ($)</label>
          <input value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} type="number" required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
        </div>
        <div className="w-28">
          <label className="block text-xs font-medium text-slate-600 mb-1">Duration</label>
          <select value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400">
            {[15,20,30,45,60,75,90,120].map(m => <option key={m} value={m}>{m} min</option>)}
          </select>
        </div>
        <button type="submit" disabled={saving} className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors">Add</button>
      </form>

      <div className="space-y-2">
        {services.map(svc => (
          <div key={svc.id} className="flex items-center justify-between p-4 border border-slate-100 rounded-xl">
            <div>
              <p className="font-semibold text-slate-800">{svc.name}</p>
              <p className="text-sm text-slate-400">{svc.duration_minutes} min</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-800">${svc.price}</span>
              <button onClick={() => deleteService(svc.id)} className="text-red-400 hover:text-red-600 text-sm transition-colors">Remove</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AvailabilityTab({ providerId }) {
  const [avail, setAvail] = useState(
    DAYS.map((_, i) => ({ day_of_week: i, start_time: '09:00', end_time: '19:00', enabled: i >= 1 && i <= 6 }))
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`/api/providers/${providerId}/availability`, { credentials: 'include' })
      .then(r => r.json()).then(rows => {
        if (rows.length) {
          setAvail(DAYS.map((_, i) => {
            const row = rows.find(r => r.day_of_week === i);
            return row ? { ...row, enabled: true } : { day_of_week: i, start_time: '09:00', end_time: '19:00', enabled: false };
          }));
        }
      });
  }, [providerId]);

  function update(i, field, val) {
    setAvail(a => a.map((row, idx) => idx === i ? { ...row, [field]: val } : row));
  }

  async function save() {
    await fetch(`/api/providers/${providerId}/availability`, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(avail),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-3">
      {avail.map((row, i) => (
        <div key={i} className="flex items-center gap-3">
          <label className="flex items-center gap-2 w-32 cursor-pointer">
            <input type="checkbox" checked={row.enabled} onChange={e => update(i, 'enabled', e.target.checked)}
              className="rounded border-slate-300 text-sky-600" />
            <span className="text-sm font-medium text-slate-700">{DAYS[i]}</span>
          </label>
          {row.enabled ? (
            <>
              <input type="time" value={row.start_time} onChange={e => update(i, 'start_time', e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
              <span className="text-slate-400 text-sm">to</span>
              <input type="time" value={row.end_time} onChange={e => update(i, 'end_time', e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
            </>
          ) : (
            <span className="text-slate-400 text-sm">Closed</span>
          )}
        </div>
      ))}
      <button onClick={save}
        className="mt-4 bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-2 rounded-lg text-sm transition-colors">
        {saved ? '✓ Saved!' : 'Save Hours'}
      </button>
    </div>
  );
}

// ── Dashboard Page ─────────────────────────────────────────────────────────

export default function Dashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('bookings');

  if (user && !user.providerId) return <Navigate to="/onboard" replace />;
  if (!user?.providerId) return (
    <div className="max-w-4xl mx-auto px-4 py-10 text-center text-slate-400">Loading...</div>
  );

  const tabs = [
    { key: 'bookings', label: 'Bookings' },
    { key: 'services', label: 'Services' },
    { key: 'availability', label: 'Availability' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Provider Dashboard</h1>
        <p className="text-slate-500">Welcome back, {user.name}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 mb-6">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${tab === t.key ? 'border-sky-600 text-sky-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        {tab === 'bookings' && <BookingsTab providerId={user.providerId} />}
        {tab === 'services' && <ServicesTab providerId={user.providerId} />}
        {tab === 'availability' && <AvailabilityTab providerId={user.providerId} />}
      </div>
    </div>
  );
}
