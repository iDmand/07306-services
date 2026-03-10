import { Link } from 'react-router-dom';

const categories = [
  { key: 'barber', label: 'Barber', emoji: '✂️', color: 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200' },
  { key: 'hair', label: 'Hair', emoji: '💇', color: 'bg-pink-50 hover:bg-pink-100 text-pink-700 border-pink-200' },
  { key: 'nails', label: 'Nails', emoji: '💅', color: 'bg-purple-50 hover:bg-purple-100 text-purple-700 border-purple-200' },
  { key: 'skincare', label: 'Skin Care', emoji: '✨', color: 'bg-green-50 hover:bg-green-100 text-green-700 border-green-200' },
  { key: 'massage', label: 'Massage', emoji: '🧘', color: 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200' },
  { key: 'spa', label: 'Spa', emoji: '🛁', color: 'bg-teal-50 hover:bg-teal-100 text-teal-700 border-teal-200' },
];

export default function CategoryGrid() {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
      {categories.map(cat => (
        <Link
          key={cat.key}
          to={`/services?category=${cat.key}`}
          className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all cursor-pointer ${cat.color}`}
        >
          <span className="text-3xl">{cat.emoji}</span>
          <span className="text-sm font-semibold">{cat.label}</span>
        </Link>
      ))}
    </div>
  );
}
