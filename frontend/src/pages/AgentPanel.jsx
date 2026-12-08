import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const NEXT_STATUS = { booked: 'in-transit', 'in-transit': 'out-for-delivery', 'out-for-delivery': 'delivered' };

export default function AgentPanel() {
  const { api } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [parcelData, hubData] = await Promise.all([api('/parcels'), api('/hubs')]);
      setParcels(parcelData.parcels);
      setHubs(hubData.hubs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const updateStatus = async (parcel) => {
    const next = NEXT_STATUS[parcel.status];
    if (!next) return;
    setBusyId(parcel._id);
    setError('');
    setNotice('');
    try {
      const data = await api(`/parcels/${parcel._id}/status`, { method: 'PATCH', body: { status: next } });
      setParcels((current) => current.map((item) => item._id === parcel._id ? { ...item, ...data.parcel } : item));
      setNotice(`${parcel.trackingId} moved to ${data.parcel.status}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const toggleHub = async (hub) => {
    setBusyId(hub._id);
    setError('');
    setNotice('');
    try {
      const data = await api(`/hubs/${hub._id}`, { method: 'PATCH', body: { isOperational: !hub.isOperational } });
      setHubs((current) => current.map((item) => item._id === hub._id ? data.hub : item));
      setNotice(`${hub.name} is now ${data.hub.isOperational ? 'operational' : 'offline'}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  if (loading) return <p className="state">Loading operations...</p>;

  const inProgress = parcels.filter((parcel) => NEXT_STATUS[parcel.status]).length;
  const operationalHubs = hubs.filter((hub) => hub.isOperational).length;

  return (
    <section>
      <div className="page-heading dashboard-heading">
        <div><p className="eyebrow">DELIVERY OPERATIONS</p><h1>Agent dashboard</h1><p className="muted">Keep deliveries moving and hubs up to date.</p></div>
      </div>
      {error && <p className="alert alert-error">{error}</p>}
      {notice && <p className="alert alert-ok">{notice}</p>}
      <div className="stat-grid">
        <article className="stat-card"><span className="stat-icon">↗</span><span className="muted small">Parcels to move</span><strong>{inProgress}</strong></article>
        <article className="stat-card"><span className="stat-icon stat-icon-green">✓</span><span className="muted small">Operational hubs</span><strong>{operationalHubs}<small> / {hubs.length}</small></strong></article>
        <article className="stat-card"><span className="stat-icon stat-icon-orange">▣</span><span className="muted small">Total parcels</span><strong>{parcels.length}</strong></article>
      </div>

      <div className="dashboard-columns">
        <section className="card dashboard-section">
          <div className="section-heading"><div><p className="eyebrow">SHIPMENTS</p><h2>All parcels</h2></div><span className="count-pill">{parcels.length}</span></div>
          {parcels.length ? (
            <div className="table-wrap"><table><thead><tr><th>Tracking</th><th>Customer</th><th>Destination</th><th>Status</th><th>Next step</th></tr></thead><tbody>
              {parcels.map((parcel) => (
                <tr key={parcel._id}>
                  <td><strong>{parcel.trackingId}</strong><span className="table-sub">ID: {parcel._id}</span></td>
                  <td>{parcel.customerId?.name || 'Unknown'}<span className="table-sub">{parcel.customerId?.email || ''}</span></td>
                  <td>{parcel.destinationCity}<span className="table-sub">{parcel.destinationPincode}</span></td>
                  <td><span className={`badge badge-${parcel.status}`}>{parcel.status}</span></td>
                  <td>{NEXT_STATUS[parcel.status] ? <button className="btn btn-small btn-primary" disabled={busyId === parcel._id} onClick={() => updateStatus(parcel)}>{busyId === parcel._id ? 'Updating...' : `Mark ${NEXT_STATUS[parcel.status]}`}</button> : <span className="muted small">No action</span>}</td>
                </tr>
              ))}
            </tbody></table></div>
          ) : <p className="muted">No parcels have been booked yet.</p>}
        </section>

        <section className="card dashboard-section">
          <div className="section-heading"><div><p className="eyebrow">NETWORK</p><h2>Hub availability</h2></div></div>
          <ul className="hub-list">
            {hubs.map((hub) => (
              <li key={hub._id}>
                <div><strong>{hub.name}</strong><span className="muted small hub-location">{hub.city} · {hub.pincode}</span><span className={`hub-state ${hub.isOperational ? 'hub-state-on' : 'hub-state-off'}`}>{hub.isOperational ? 'Operational' : 'Offline'}</span></div>
                <button className={`btn ${hub.isOperational ? 'btn-ghost' : 'btn-primary'}`} disabled={busyId === hub._id} onClick={() => toggleHub(hub)}>{busyId === hub._id ? 'Updating...' : hub.isOperational ? 'Mark offline' : 'Bring online'}</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
