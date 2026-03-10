import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getNext14Days() {
  const days = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}

export default function Book() {
  const { providerId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [provider, setProvider] = useState(null);
  const [step, setStep] = useState(1); // 1=service, 2=date/time, 3=confirm
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/providers/${providerId}`, { credentials: 'include' })
      .then(r => r.json())
      .then(setProvider);
  }, [providerId]);

  useEffect(() => {
    if (!selectedDate || !selectedService) return;
    setSlots([]);
    setSelectedSlot('');
    fetch(`/api/providers/${providerId}/availability/slots?date=${selectedDate}`, { credentials: 'include' })
      .then(r => r.json())
      .then(setSlots);
  }, [selectedDate, selectedService]);

  async function confirmBooking() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider_id: parseInt(providerId),
          service_id: selectedService.id,
          date: selectedDate,
          start_time: selectedSlot,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed');
      setBooking(data);
      setStep(4);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!provider) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600" />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Book at {provider.name}</h1>
        <p className="text-slate-500 text-sm">{provider.address}</p>
      </div>

      {/* Stepper */}
      <div className="flex gap-1 mb-8">
        {['Service', 'Date & Time', 'Confirm'].map((label, i) => (
          <div key={i} className={`flex-1 h-1.5 rounded-full ${step > i + 1 ? 'bg-green-400' : step === i + 1 ? 'bg-sky-500' : 'bg-slate-200'}`} />
        ))}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">{error}</div>}

      {/* Step 1: Pick service */}
      {step === 1 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Select a Service</h2>
          <div className="space-y-2">
            {(provider.services || []).length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-6">This provider hasn't added any services yet.</p>
            ) : (provider.services || []).map(svc => (
              <button key={svc.id} onClick={() => { setSelectedService(svc); setStep(2); }}
                className="w-full flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-sky-400 hover:bg-sky-50 transition-all text-left group">
                <div>
                  <p className="font-semibold text-slate-800 group-hover:text-sky-700">{svc.name}</p>
                  <p className="text-sm text-slate-400">{svc.duration_minutes} min</p>
                </div>
                <span className="font-bold text-slate-900">${svc.price}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Pick date & time */}
      {step === 2 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-1">Choose Date & Time</h2>
          <p className="text-sm text-slate-500 mb-4">{selectedService.name} · ${selectedService.price} · {selectedService.duration_minutes} min</p>

          {/* Date picker */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
            {getNext14Days().map(date => {
              const d = new Date(date + 'T12:00:00');
              return (
                <button key={date} onClick={() => setSelectedDate(date)}
                  className={`flex-shrink-0 flex flex-col items-center px-3 py-2 rounded-xl border text-sm transition-all ${selectedDate === date ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-200 text-slate-600 hover:border-sky-400'}`}>
                  <span className="text-xs font-medium">{DAYS[d.getDay()]}</span>
                  <span className="font-bold text-base">{d.getDate()}</span>
                </button>
              );
            })}
          </div>

          {/* Time slots */}
          {selectedDate && (
            slots.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">No available slots on this date.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2 mb-6">
                {slots.map(slot => (
                  <button key={slot} onClick={() => setSelectedSlot(slot)}
                    className={`py-2 rounded-lg border text-sm font-medium transition-all ${selectedSlot === slot ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-200 text-slate-600 hover:border-sky-400'}`}>
                    {slot}
                  </button>
                ))}
              </div>
            )
          )}

          <div className="flex gap-3">
            <button onClick={() => { setStep(1); setSelectedDate(''); setSelectedSlot(''); }}
              className="flex-1 border border-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl hover:bg-slate-50">← Back</button>
            <button onClick={() => setStep(3)} disabled={!selectedSlot}
              className="flex-1 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-bold py-2.5 rounded-xl transition-colors">Next →</button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === 3 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Confirm Booking</h2>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm"><span className="text-slate-500">Provider</span><span className="font-medium text-slate-800">{provider.name}</span></div>
            <div className="flex justify-between text-sm"><span className="text-slate-500">Service</span><span className="font-medium text-slate-800">{selectedService.name}</span></div>
            <div className="flex justify-between text-sm"><span className="text-slate-500">Date</span><span className="font-medium text-slate-800">{new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span></div>
            <div className="flex justify-between text-sm"><span className="text-slate-500">Time</span><span className="font-medium text-slate-800">{selectedSlot}</span></div>
            <div className="flex justify-between text-sm border-t pt-3"><span className="text-slate-500 font-semibold">Total</span><span className="font-bold text-slate-900 text-base">${selectedService.price}</span></div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
              placeholder="Any requests for your provider..." />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep(2)} className="flex-1 border border-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl hover:bg-slate-50">← Back</button>
            <button onClick={confirmBooking} disabled={loading}
              className="flex-1 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition-colors">
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Success */}
      {step === 4 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Booking Confirmed!</h2>
          <p className="text-slate-500 mb-6">Your appointment at <strong>{provider.name}</strong> is booked for {selectedDate} at {selectedSlot}.</p>
          <button onClick={() => navigate('/')} className="bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 px-8 rounded-xl transition-colors">Back to Home</button>
        </div>
      )}
    </div>
  );
}
