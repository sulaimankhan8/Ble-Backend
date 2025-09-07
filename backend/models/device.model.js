const mongoose = require('mongoose');

const DeviceSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, unique: true },
  name: { type: String },
  owner: { type: String },
  lastSeen: { type: Date },
  lastLocation: {
    lat: Number,
    lon: Number,
    ts: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('Device', DeviceSchema);
