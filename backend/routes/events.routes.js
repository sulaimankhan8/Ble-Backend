const express = require('express');
const router = express.Router();
const Event = require('../models/event.model');
const Device = require('../models/device.model');

/**
 * POST /api/events
 * Accepts a single event. Body:
 * {
 *  deviceId: "owner-device-id",
 *  ts: "2025-09-08T12:00:00Z",
 *  lat: 12.34,
 *  lon: 56.78,
 *  rssi: -60,
 *  sourceDeviceId: "device-that-broadcasted", // optional
 *  uploaderDeviceId: "device-that-uploaded-this", // optional (relay)
 *  relayed: true|false // optional
 * }
 */
router.post('/', async (req, res) => {
  try {
    const { deviceId, ts, lat, lon, rssi, sourceDeviceId, uploaderDeviceId, relayed } = req.body;
    if (!deviceId) return res.status(400).json({ error: 'deviceId required' });

    const timestamp = ts ? new Date(ts) : new Date();

    const ev = await Event.create({
      deviceId,
      ts: timestamp,
      lat,
      lon,
      rssi,
      sourceDeviceId: sourceDeviceId || null,
      uploaderDeviceId: uploaderDeviceId || null,
      relayed: !!relayed
    });

    // update device last-known info if coordinates present
    if (lat !== undefined && lon !== undefined) {
      await Device.findOneAndUpdate(
        { deviceId },
        {
          $set: {
            lastSeen: new Date(),
            lastLocation: {
              lat: lat,
              lon: lon,
              ts: timestamp
            }
          }
        },
        { upsert: true }
      );
    } else {
      // still update lastSeen
      await Device.findOneAndUpdate(
        { deviceId },
        { $set: { lastSeen: new Date() } },
        { upsert: true }
      );
    }

    // Emit real-time update
    try {
      const io = req.app.get('io');
      if (io) {
        io.emit('event:new', {
          deviceId: ev.deviceId,
          ts: ev.ts,
          lat: ev.lat,
          lon: ev.lon,
          rssi: ev.rssi,
          sourceDeviceId: ev.sourceDeviceId,
          uploaderDeviceId: ev.uploaderDeviceId,
          relayed: ev.relayed
        });
      }
    } catch (e) {
      console.warn('Socket emit failed', e);
    }

    res.status(201).json(ev);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * POST /api/events/batch
 * Accepts an array of events. Useful for relay devices forwarding multiple cached events.
 * Body: [ { event1 }, { event2 }, ... ]
 */
router.post('/batch', async (req, res) => {
  try {
    const events = Array.isArray(req.body) ? req.body : (req.body.events || []);
    if (!events.length) return res.status(400).json({ error: 'No events provided' });

    const created = [];
    for (const item of events) {
      const { deviceId, ts, lat, lon, rssi, sourceDeviceId, uploaderDeviceId, relayed } = item;
      if (!deviceId) continue; // skip invalid
      const timestamp = ts ? new Date(ts) : new Date();
      const ev = await Event.create({
        deviceId,
        ts: timestamp,
        lat,
        lon,
        rssi,
        sourceDeviceId: sourceDeviceId || null,
        uploaderDeviceId: uploaderDeviceId || null,
        relayed: !!relayed
      });

      if (lat !== undefined && lon !== undefined) {
        await Device.findOneAndUpdate(
          { deviceId },
          { $set: { lastSeen: new Date(), lastLocation: { lat, lon, ts: timestamp } } },
          { upsert: true }
        );
      } else {
        await Device.findOneAndUpdate({ deviceId }, { $set: { lastSeen: new Date() } }, { upsert: true });
      }

      created.push(ev);

      // emit event per created
      try {
        const io = req.app.get('io');
        if (io) {
          io.emit('event:new', {
            deviceId: ev.deviceId,
            ts: ev.ts,
            lat: ev.lat,
            lon: ev.lon,
            rssi: ev.rssi,
            sourceDeviceId: ev.sourceDeviceId,
            uploaderDeviceId: ev.uploaderDeviceId,
            relayed: ev.relayed
          });
        }
      } catch (e) {}
    }

    res.status(201).json({ created: created.length });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// get last event for device
router.get('/:deviceId/last', async (req, res) => {
  try {
    const ev = await Event.findOne({ deviceId: req.params.deviceId }).sort({ ts: -1 });
    if (!ev) return res.status(404).json({ error: 'No events' });
    res.json(ev);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// list events (optional deviceId)
router.get('/', async (req, res) => {
  try {
    const q = {};
    if (req.query.deviceId) q.deviceId = req.query.deviceId;
    const page = Math.max(0, parseInt(req.query.page || '0'));
    const size = Math.min(500, Math.max(1, parseInt(req.query.size || '50')));
    const events = await Event.find(q).sort({ ts: -1 }).skip(page * size).limit(size);
    res.json(events);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
