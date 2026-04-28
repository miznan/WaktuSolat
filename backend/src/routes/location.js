import express from 'express';

const router = express.Router();

/**
 * POST /api/location/reverse-geocode
 * Convert coordinates to location name
 */
router.post('/reverse-geocode', async (req, res) => {
  try {
    const { lat, lng } = req.body;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude required' });
    }

    // Placeholder for reverse geocoding
    // In production, use a service like Nominatim or Google Maps API
    const locationName = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

    res.json({
      coordinates: { lat, lng },
      location: locationName,
      zone: 'WP' // Replace with actual zone lookup
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
