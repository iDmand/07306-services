import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CategoryGrid from '../components/CategoryGrid';
import ProviderCard from '../components/ProviderCard';

export default function Home() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    fetch('/api/providers')
      .then(r => r.json())
      .then(data => {
        const sorted = [...data].sort((a, b) => b.rating - a.rating || b.review_count - a.review_count);
        setFeatured(sorted.slice(0, 4));
      });
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-sky-600 to-sky-800 text-white py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Book Local Services in<br />
            <span className="text-sky-200">Jersey City 07306</span>
          </h1>
          <p className="text-sky-100 text-lg mb-8">
            Discover and book top-rated barbers, salons, spas, and more — all in your neighborhood.
          </p>
          <Link
            to="/services"
            className="inline-block bg-white text-sky-700 font-bold py-3 px-8 rounded-full hover:bg-sky-50 transition-colors text-lg shadow-lg"
          >
            Browse All Services
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">Browse by Category</h2>
        <CategoryGrid />
      </section>

      {/* Featured Providers */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Top Rated Near You</h2>
          <Link to="/services" className="text-sky-600 hover:text-sky-700 text-sm font-semibold">
            See all →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map(p => (
            <ProviderCard key={p.id} provider={p} />
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="bg-slate-800 text-white py-12 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h3 className="text-2xl font-bold mb-2">Your neighborhood, one booking away.</h3>
          <p className="text-slate-400 mb-6">All providers are verified and based in the 07306 area of Jersey City, NJ.</p>
          <Link
            to="/services"
            className="inline-block bg-sky-500 hover:bg-sky-400 text-white font-bold py-3 px-8 rounded-full transition-colors"
          >
            Find a Provider
          </Link>
        </div>
      </section>
    </div>
  );
}
