import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

function PeopleTable({ title, eyebrow, people, emptyLabel }) {
  return (
    <section className="card dashboard-section">
      <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><span className="count-pill">{people.length}</span></div>
      {people.length ? <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Joined</th></tr></thead><tbody>
        {people.map((person) => <tr key={person._id}><td><strong>{person.name}</strong></td><td>{person.email}</td><td>{new Date(person.createdAt).toLocaleDateString()}</td></tr>)}
      </tbody></table></div> : <p className="muted">{emptyLabel}</p>}
    </section>
  );
}

export default function AdminDashboard() {
  const { api } = useAuth();
  const [data, setData] = useState({ customers: [], agents: [], hubs: [], parcels: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/dashboard')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [api]);

  if (loading) return <p className="state">Loading admin dashboard...</p>;

  const { customers, agents, hubs, parcels } = data;
  const operationalHubs = hubs.filter((hub) => hub.isOperational).length;

  return (
    <section>
      <div className="page-heading dashboard-heading">
        <div><p className="eyebrow">SYSTEM OVERVIEW</p><h1>Admin dashboard</h1><p className="muted">A complete view of people, hubs, and parcel activity.</p></div>
      </div>
      {error && <p className="alert alert-error">{error}</p>}
      <div className="stat-grid stat-grid-four">
        <article className="stat-card"><span className="stat-icon">♙</span><span className="muted small">Customers</span><strong>{customers.length}</strong></article>
        <article className="stat-card"><span className="stat-icon stat-icon-green">♧</span><span className="muted small">Delivery agents</span><strong>{agents.length}</strong></article>
        <article className="stat-card"><span className="stat-icon stat-icon-orange">⌖</span><span className="muted small">Active hubs</span><strong>{operationalHubs}<small> / {hubs.length}</small></strong></article>
        <article className="stat-card"><span className="stat-icon stat-icon-purple">▣</span><span className="muted small">Parcels</span><strong>{parcels.length}</strong></article>
      </div>

      <div className="dashboard-columns">
        <PeopleTable title="Customers" eyebrow="CUSTOMER ACCOUNTS" people={customers} emptyLabel="No customers have registered yet." />
        <PeopleTable title="Delivery agents" eyebrow="STAFF ACCOUNTS" people={agents} emptyLabel="No delivery agents have been added yet." />
      </div>

      <section className="card dashboard-section dashboard-wide">
        <div className="section-heading"><div><p className="eyebrow">NETWORK</p><h2>Hubs</h2></div><span className="count-pill">{hubs.length}</span></div>
        {hubs.length ? <div className="table-wrap"><table><thead><tr><th>Hub</th><th>City</th><th>Pincode</th><th>Availability</th></tr></thead><tbody>
          {hubs.map((hub) => <tr key={hub._id}><td><strong>{hub.name}</strong></td><td>{hub.city}</td><td>{hub.pincode}</td><td><span className={`hub-state ${hub.isOperational ? 'hub-state-on' : 'hub-state-off'}`}>{hub.isOperational ? 'Operational' : 'Offline'}</span></td></tr>)}
        </tbody></table></div> : <p className="muted">No hubs configured.</p>}
      </section>

      <section className="card dashboard-section dashboard-wide">
        <div className="section-heading"><div><p className="eyebrow">FULFILLMENT</p><h2>All parcels</h2></div><span className="count-pill">{parcels.length}</span></div>
        {parcels.length ? <div className="table-wrap"><table><thead><tr><th>Tracking</th><th>Customer</th><th>From</th><th>Destination</th><th>Weight</th><th>Charge</th><th>Status</th></tr></thead><tbody>
          {parcels.map((parcel) => <tr key={parcel._id}>
            <td><strong>{parcel.trackingId}</strong><span className="table-sub">ID: {parcel._id}</span></td>
            <td>{parcel.customerId?.name || 'Unknown'}<span className="table-sub">{parcel.customerId?.email || ''}</span></td>
            <td>{parcel.originHub?.name || '—'}</td>
            <td>{parcel.destinationCity}<span className="table-sub">{parcel.destinationPincode}</span></td>
            <td>{parcel.weightKg} kg</td><td>₹{parcel.charge}</td><td><span className={`badge badge-${parcel.status}`}>{parcel.status}</span></td>
          </tr>)}
        </tbody></table></div> : <p className="muted">No parcels booked yet.</p>}
      </section>
    </section>
  );
}
