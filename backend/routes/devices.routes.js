const express = require('express');
const router = express.Router();
const Device = require('../models/device.model');

// create/update device
router.post('/', async (req, res) => {
  try {
    const { deviceId, name, owner } = req.body;
    if (!deviceId) return res.status(400).json({ error: 'deviceId required' });

    const doc = await Device.findOneAndUpdate(
      { deviceId },
      { $set: { name, owner } },
      { upsert: true, new: true }
    );
    res.json(doc);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// list devices
router.get('/', async (req, res) => {
  try {
    const list = await Device.find().sort({ updatedAt: -1 }).limit(500);
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// fetch device
router.get('/:deviceId', async (req, res) => {
  try {
    const d = await Device.findOne({ deviceId: req.params.deviceId });
    if (!d) return res.status(404).json({ error: 'Not found' });
    res.json(d);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
