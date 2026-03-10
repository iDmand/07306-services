import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProviderCard from '../components/ProviderCard';

const CATEGORIES = [
  { key: '', label: 'All' },
  { key: 'barber', label: 'Barber' },
  { key: 'hair', label: 'Hair' },
  { key: 'nails', label: 'Nails' },
  { key: 'skincare', label: 'Skin Care' },
  { key: 'massage', label: 'Massage' },
  { key: 'spa', label: 'Spa' },
];

export default function Services() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  const category = searchParams.get('category') || '';
  const q = searchParams.get('q') || '';

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (q) params.set('q', q);

    fetch(`/api/providers?${params}`)
      .then(r => r.json())
      .then(data => {
        setProviders(data);
        setLoading(false);
      });
  }, [category, q]);

  function setCategory(cat) {
    const next = new URLSearchParams();
    if (cat) next.set('category', cat);
    setSearchParams(next);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-1">
          {q ? `Results for "${q}"` : category ? `${CATEGORIES.find(c => c.key === category)?.label} Services` : 'All Services'}
        </h1>
        <p className="text-slate-500">Jersey City, NJ 07306</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap mb-8">
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            onClick={() => setCategory(cat.key)}
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
              category === cat.key
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-white text-slate-600 border-slate-200 hover:border-sky-400 hover:text-sky-600'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-sm border border-slate-100 h-64 animate-pulse" />
          ))}
        </div>
      ) : providers.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <span className="text-5xl block mb-4">🔍</span>
          <p className="text-lg">No providers found. Try a different search.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500 mb-4">{providers.length} provider{providers.length !== 1 ? 's' : ''} found</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {providers.map(p => (
              <ProviderCard key={p.id} provider={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
