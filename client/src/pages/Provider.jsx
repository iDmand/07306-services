import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

function StarRating({ rating }) {
  const r = rating || 0;
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map(i => (
        <span key={i} className={i <= Math.round(r) ? 'text-yellow-400' : 'text-slate-200'}>★</span>
      ))}
      {r > 0 && <span className="ml-1 font-semibold text-slate-700">{r.toFixed(1)}</span>}
    </div>
  );
}

export default function Provider() {
  const { id } = useParams();
  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`/api/providers/${id}`)
      .then(r => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then(data => {
        setProvider(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Provider not found.');
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-1/3 mb-4" />
        <div className="h-4 bg-slate-100 rounded w-1/2 mb-8" />
        <div className="h-96 bg-slate-100 rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <p className="text-slate-500 text-lg">{error}</p>
        <Link to="/services" className="mt-4 inline-block text-sky-600 hover:underline">← Back to Services</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Breadcrumb */}
      <div className="text-sm text-slate-500 mb-6">
        <Link to="/" className="hover:text-sky-600">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/services" className="hover:text-sky-600">Services</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-800">{provider.name}</span>
      </div>

      {/* Provider header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-start gap-4">
          <div className="bg-gradient-to-br from-sky-100 to-sky-200 rounded-xl w-20 h-20 flex items-center justify-center text-4xl flex-shrink-0">
            {provider.category === 'barber' ? '✂️' :
             provider.category === 'hair' ? '💇' :
             provider.category === 'nails' ? '💅' :
             provider.category === 'skincare' ? '✨' :
             provider.category === 'massage' ? '🧘' : '🛁'}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-slate-900 mb-1">{provider.name}</h1>
            <StarRating rating={provider.rating} />
            {(provider.review_count > 0) && <p className="text-sm text-slate-500 mt-1">({provider.review_count} reviews)</p>}
            <p className="text-sm text-slate-600 mt-2 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {provider.address}
            </p>
            {provider.phone && (
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <a href={`tel:${provider.phone}`} className="hover:text-sky-600">{provider.phone}</a>
              </p>
            )}
            {provider.hours && (
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {provider.hours}
              </p>
            )}
          </div>
        </div>

        {provider.description && (
          <p className="mt-4 text-slate-600 text-sm border-t border-slate-100 pt-4">{provider.description}</p>
        )}
      </div>

      {/* Services list */}
      {provider.services && provider.services.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Services & Prices</h2>
          <div className="divide-y divide-slate-100">
            {provider.services.map((svc, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-800">{svc.name}</p>
                  <p className="text-sm text-slate-400">{svc.duration}</p>
                </div>
                <span className="font-bold text-slate-900">${svc.price}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Booking CTA */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center">
        <div className="text-5xl mb-4">📅</div>
        <h2 className="text-xl font-bold text-slate-800 mb-2">Ready to Book?</h2>
        <p className="text-slate-500 text-sm mb-6 max-w-sm mx-auto">
          Book your appointment at {provider.name} directly — no third-party required.
        </p>
        <Link
          to={`/book/${provider.id}`}
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 px-8 rounded-xl transition-colors text-base shadow-md"
        >
          Book Now
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
