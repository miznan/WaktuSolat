import { Router, Request, Response } from 'express';

const router = Router();

interface ReverseGeocodeBody {
  lat: number;
  lng: number;
}

/**
 * POST /api/location/reverse-geocode
 * Convert coordinates to location name
 */
router.post('/reverse-geocode', async (req: Request<{}, {}, ReverseGeocodeBody>, res: Response): Promise<void> => {
  try {
    const { lat, lng } = req.body;

    if (!lat || !lng) {
      res.status(400).json({ error: 'Latitude and longitude required' });
      return;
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
    const errorMessage = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: errorMessage });
  }
});

export default router;
