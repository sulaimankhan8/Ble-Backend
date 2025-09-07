const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },     // whose location this is
  ts: { type: Date, required: true },             // time of the location fix
  lat: Number,
  lon: Number,
  rssi: Number,
  sourceDeviceId: String,     // which device originally broadcasted it (if any)
  uploaderDeviceId: String,   // which device uploaded this event (relay uploader or same as source)
  relayed: { type: Boolean, default: false }     // true if uploaded by a relay device
}, { timestamps: true });

// helpful queries
EventSchema.index({ deviceId: 1, ts: -1 });

module.exports = mongoose.model('Event', EventSchema);
