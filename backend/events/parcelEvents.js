const EventEmitter = require('events');

// Custom emitter: the booking controller emits, the notification listener reacts.
class ParcelEmitter extends EventEmitter {}
module.exports = new ParcelEmitter();
