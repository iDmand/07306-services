import { Link } from 'react-router-dom';

const categoryColors = {
  barber: 'bg-blue-100 text-blue-700',
  hair: 'bg-pink-100 text-pink-700',
  nails: 'bg-purple-100 text-purple-700',
  skincare: 'bg-green-100 text-green-700',
  massage: 'bg-amber-100 text-amber-700',
  spa: 'bg-teal-100 text-teal-700',
};

function StarRating({ rating }) {
  const r = rating || 0;
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map(i => (
        <span key={i} className={i <= Math.round(r) ? 'text-yellow-400' : 'text-slate-200'}>★</span>
      ))}
      {r > 0 && <span className="font-semibold text-slate-800">{r.toFixed(1)}</span>}
    </div>
  );
}

export default function ProviderCard({ provider }) {
  const badgeColor = categoryColors[provider.category] || 'bg-slate-100 text-slate-700';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col">
      <div className="bg-gradient-to-br from-slate-100 to-slate-200 h-36 flex items-center justify-center">
        <span className="text-6xl">
          {provider.category === 'barber' ? '✂️' :
           provider.category === 'hair' ? '💇' :
           provider.category === 'nails' ? '💅' :
           provider.category === 'skincare' ? '✨' :
           provider.category === 'massage' ? '🧘' : '🛁'}
        </span>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-bold text-slate-900 text-base leading-snug">{provider.name}</h3>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 capitalize ${badgeColor}`}>
            {provider.category}
          </span>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-500 mb-2">
          <StarRating rating={provider.rating} />
          {(provider.review_count > 0) && <span>({provider.review_count} reviews)</span>}
        </div>

        <p className="text-sm text-slate-500 mb-1 flex items-start gap-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {provider.address}
        </p>

        {provider.hours && (
          <p className="text-xs text-slate-400 mb-3">
            {provider.hours}
          </p>
        )}

        <div className="mt-auto pt-3 border-t border-slate-100">
          <Link
            to={`/provider/${provider.id}`}
            className="block w-full text-center bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2 px-4 rounded-xl transition-colors text-sm"
          >
            Book Now
          </Link>
        </div>
      </div>
    </div>
  );
}
