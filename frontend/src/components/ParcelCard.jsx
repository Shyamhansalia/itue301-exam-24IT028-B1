// Props: parcel, onCancel(id), cancelling (boolean)
export default function ParcelCard({ parcel, onCancel, cancelling }) {
  return (
    <article className="card parcel">
      <div className="parcel-top">
        <div>
          <h3 className="tracking">{parcel.trackingId}</h3>
          <p className="muted small">Parcel ID: {parcel._id}</p>
        </div>
        <div className="badges">
          {parcel.service === 'express' && <span className="tag-express">EXPRESS</span>}
          <span className={`badge badge-${parcel.status}`}>{parcel.status}</span>
        </div>
      </div>

      <dl className="details">
        <div><dt>From</dt><dd>{parcel.originHub?.name} ({parcel.originHub?.city})</dd></div>
        <div><dt>To</dt><dd>{parcel.destinationCity} – {parcel.destinationPincode}</dd></div>
        <div><dt>Weight</dt><dd>{parcel.weightKg} kg</dd></div>
        <div><dt>Charge</dt><dd>₹{parcel.charge}</dd></div>
        <div><dt>Booked on</dt><dd>{new Date(parcel.createdAt).toLocaleString()}</dd></div>
      </dl>

      {parcel.status === 'booked' && (
        <button className="btn btn-danger" disabled={cancelling} onClick={() => onCancel(parcel._id)}>
          {cancelling ? 'Cancelling…' : 'Cancel parcel'}
        </button>
      )}
    </article>
  );
}
