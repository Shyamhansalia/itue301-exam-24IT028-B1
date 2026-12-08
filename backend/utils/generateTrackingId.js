const crypto = require('crypto');

// Example: SP48201937 ("SP" + 8 random digits). Uniqueness is enforced by the
// unique index on Parcel.trackingId; the controller retries on a rare collision.
module.exports = function generateTrackingId() {
  return 'SP' + crypto.randomInt(0, 100000000).toString().padStart(8, '0');
};
