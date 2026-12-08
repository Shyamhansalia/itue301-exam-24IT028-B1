import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function CustomerDashboard() {
  const { api, user } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/parcels/my')
      .then((data) => setParcels(data.parcels))
      .catch((err) => setError(err.message));
  }, [api]);

  const active = parcels.filter((parcel) => ['booked', 'in-transit', 'out-for-delivery'].includes(parcel.status));
  const delivered = parcels.filter((parcel) => parcel.status === 'delivered');
  const latest = parcels.slice(0, 3);

  return (
    <section>
      <div className="page-heading dashboard-heading">
        <div>
          <p className="eyebrow">CUSTOMER DASHBOARD</p>
          <h1>Good to see you, {user?.name?.split(' ')[0]}.</h1>
          <p className="muted">Your parcels and deliveries, all in one place.</p>
        </div>
        <Link className="btn btn-primary" to="/book">Book a parcel</Link>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      <div className="stat-grid">
        <article className="stat-card"><span className="stat-icon">↗</span><span className="muted small">In progress</span><strong>{active.length}</strong></article>
        <article className="stat-card"><span className="stat-icon stat-icon-green">✓</span><span className="muted small">Delivered</span><strong>{delivered.length}</strong></article>
        <article className="stat-card"><span className="stat-icon stat-icon-orange">▣</span><span className="muted small">All parcels</span><strong>{parcels.length}</strong></article>
      </div>

      <div className="section-heading">
        <div><p className="eyebrow">RECENT ACTIVITY</p><h2>Your latest parcels</h2></div>
        <Link to="/my-parcels">View all parcels</Link>
      </div>
      {latest.length ? (
        <div className="grid">
          {latest.map((parcel) => (
            <article className="card parcel" key={parcel._id}>
              <div className="parcel-top"><div><h3 className="tracking">{parcel.trackingId}</h3><p className="muted small">To {parcel.destinationCity}</p></div><span className={`badge badge-${parcel.status}`}>{parcel.status}</span></div>
              <div className="dashboard-parcel-meta"><span>{parcel.originHub?.city || 'Origin hub'}</span><span aria-hidden="true">→</span><strong>{parcel.destinationCity}</strong></div>
              <Link to="/my-parcels">Track parcel <span aria-hidden="true">→</span></Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="card empty-panel"><h3>No parcels yet</h3><p className="muted">Book your first delivery and its tracking details will show up here.</p><Link className="btn btn-primary" to="/book">Book your first parcel</Link></div>
      )}
    </section>
  );
}
