const parcelEvents = require('./parcelEvents');

// Separate listener file: simulates sending an SMS that takes 2 seconds.
// It runs AFTER the API has already responded, so it never delays the request.
parcelEvents.on('parcel.booked', (parcel) => {
  console.log(`[Notification] ${new Date().toISOString()} SMS job started for ${parcel.trackingId}`);
  setTimeout(() => {
    console.log(`[Notification] ${new Date().toISOString()} SMS sent for ${parcel.trackingId} (2s simulated delay)`);
  }, 2000);
});
