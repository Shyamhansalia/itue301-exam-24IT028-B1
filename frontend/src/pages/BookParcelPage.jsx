import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const EMPTY = { originHub: '', destinationCity: '', destinationPincode: '', weightKg: '', service: 'standard' };

export default function BookParcelPage() {
  const { api } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(null);

  useEffect(() => {
    api('/hubs')
      .then((data) => setHubs(data.hubs))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [api]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Live estimate: derived during render (no state, no effect).
  const weight = parseFloat(form.weightKg);
  const weightValid = weight >= 0.1 && weight <= 30;
  const estimate = weightValid ? Math.round((50 + 20 * weight) * (form.service === 'express' ? 1.5 : 1)) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await api('/parcels', { method: 'POST', body: { ...form, weightKg: weight } });
      setBooked(data.parcel);
      setForm(EMPTY);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="state">Loading hubs…</p>;

  return (
    <div className="two-col">
      <form className="card form" onSubmit={handleSubmit}>
        <p className="eyebrow">SHIP WITH SWIFTPARCEL</p>
        <h2>Book a parcel</h2>
        {error && <p className="alert alert-error">{error}</p>}

        {booked && (
          <div className="alert alert-ok">
            <strong>Parcel booked!</strong>
            <div className="tracking-big">{booked.trackingId}</div>
            Charge: ₹{booked.charge}. <Link to="/my-parcels">View my parcels</Link>
          </div>
        )}

        <label>Origin hub
          <select name="originHub" value={form.originHub} onChange={update} required>
            <option value="">Select a hub…</option>
            {hubs.map((h) => (
              <option key={h._id} value={h._id} disabled={!h.isOperational}>
                {h.name} – {h.city}{h.isOperational ? '' : ' (not operational)'}
              </option>
            ))}
          </select>
        </label>
        <label>Destination city
          <input name="destinationCity" value={form.destinationCity} onChange={update} required />
        </label>
        <label>Destination pincode
          <input name="destinationPincode" value={form.destinationPincode} onChange={update} inputMode="numeric" maxLength={6} pattern="\d{6}" title="6 digits" required />
        </label>
        <label>Weight (kg, 0.1 to 30)
          <input name="weightKg" type="number" step="0.1" min="0.1" max="30" value={form.weightKg} onChange={update} required />
        </label>

        <fieldset className="service">
          <legend>Service</legend>
          {['standard', 'express'].map((s) => (
            <label key={s} className={`radio ${form.service === s ? 'on' : ''}`}>
              <input type="radio" name="service" value={s} checked={form.service === s} onChange={update} />
              {s === 'standard' ? 'Standard' : 'Express (×1.5)'}
            </label>
          ))}
        </fieldset>

        <button className="btn btn-primary" disabled={submitting || !weightValid}>
          {submitting ? 'Booking…' : 'Book parcel'}
        </button>
      </form>

      <aside className="card estimate">
        <h3>Estimated charge</h3>
        <p className="price">{estimate !== null ? `₹${estimate}` : '—'}</p>
        <p className="muted small">₹50 + ₹20 per kg{form.service === 'express' ? ', × 1.5 for express' : ''}, rounded to the nearest rupee. The server confirms the final charge.</p>
        {!weightValid && form.weightKg !== '' && <p className="alert alert-error">Weight must be between 0.1 and 30 kg.</p>}
      </aside>
    </div>
  );
}
