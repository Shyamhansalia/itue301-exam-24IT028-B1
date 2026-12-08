import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FILTERS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { api } = useAuth(); // api() logs the user out automatically on a 401
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);

  // One request on load. Filtering below never calls the API.
  useEffect(() => {
    api('/parcels/my')
      .then((data) => setParcels(data.parcels))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [api]);

  const handleCancel = async (id) => {
    setCancellingId(id);
    setError('');
    try {
      const data = await api(`/parcels/${id}/cancel`, { method: 'PATCH' });
      setParcels((list) => list.map((p) => (p._id === id ? data.parcel : p))); // update local list only
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  // Derived values (computed during render)
  const visible = filter === 'all' ? parcels : parcels.filter((p) => p.status === filter);
  const countOf = (f) => (f === 'all' ? parcels.length : parcels.filter((p) => p.status === f).length);

  if (loading) return <p className="state">Loading your parcels…</p>;

  return (
    <section>
      <p className="eyebrow">YOUR SHIPMENTS</p>
      <h2>My parcels</h2>
      {error && <p className="alert alert-error">{error}</p>}

      <div className="filters" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f} ({countOf(f)})
          </button>
        ))}
      </div>

      {parcels.length === 0 && !error && (
        <p className="state">You have no parcels yet. <Link to="/book">Book your first parcel</Link>.</p>
      )}
      {parcels.length > 0 && visible.length === 0 && <p className="state">No parcels with status “{filter}”.</p>}

      <div className="grid">
        {visible.map((p) => (
          <ParcelCard key={p._id} parcel={p} onCancel={handleCancel} cancelling={cancellingId === p._id} />
        ))}
      </div>
    </section>
  );
}
