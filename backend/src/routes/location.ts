import express from 'express';
import { getZoneFromCoordinates } from '../services/jakimService.js';

const router = express.Router();

// State/district names for zones
const ZONE_NAMES: Record<string, { state: string; location: string }> = {
  'WLY01': { state: 'Wilayah Persekutuan', location: 'Kuala Lumpur & Putrajaya' },
  'WLY02': { state: 'Wilayah Persekutuan', location: 'Labuan' },
  'PRL01': { state: 'Perlis', location: 'Kangar' },
  'KDH01': { state: 'Kedah', location: 'Kota Setar, Kubang Pasu, Pokok Sena' },
  'KDH02': { state: 'Kedah', location: 'Kuala Muda, Yan, Pendang' },
  'KDH03': { state: 'Kedah', location: 'Padang Terap, Sik' },
  'KDH04': { state: 'Kedah', location: 'Baling' },
  'KDH05': { state: 'Kedah', location: 'Kulim, Bandar Baharu' },
  'KDH06': { state: 'Kedah', location: 'Langkawi' },
  'KDH07': { state: 'Kedah', location: 'Puncak Gunung Jerai' },
  'PNG01': { state: 'Pulau Pinang', location: 'Seluruh Negeri' },
  'PRK01': { state: 'Perak', location: 'Tapah, Slim River, Tanjung Malim' },
  'PRK02': { state: 'Perak', location: 'Ipoh, Batu Gajah, Kampar, Sg. Siput, Kuala Kangsar' },
  'PRK03': { state: 'Perak', location: 'Pengkalan Hulu, Grik, Lenggong' },
  'PRK04': { state: 'Perak', location: 'Temengor, Belum' },
  'PRK05': { state: 'Perak', location: 'Teluk Intan, Bagan Datuk, Kg. Gajah, Sri Iskandar, Beruas, Parit, Lumut, Sitiawan, Pulau Pangkor' },
  'PRK06': { state: 'Perak', location: 'Selama, Taiping, Bagan Serai, Parit Buntar' },
  'PRK07': { state: 'Perak', location: 'Bukit Larut' },
  'SGR01': { state: 'Selangor', location: 'Hulu Selangor, Gombak, Petaling, Sepang, Hulu Langat, S.Alam' },
  'SGR02': { state: 'Selangor', location: 'Kuala Selangor, Sabak Bernam' },
  'SGR03': { state: 'Selangor', location: 'Klang, Kuala Langat' },
  'PHG01': { state: 'Pahang', location: 'Pulau Tioman' },
  'PHG02': { state: 'Pahang', location: 'Kuantan, Pekan, Rompin, Muadzam Shah' },
  'PHG03': { state: 'Pahang', location: 'Maran, Chenor, Temerloh, Bera, Jengka' },
  'PHG04': { state: 'Pahang', location: 'Bentong, Raub, Kuala Lipis, Jerantut' },
  'PHG05': { state: 'Pahang', location: 'Genting Sempah, Janda Baik, Bukit Tinggi' },
  'PHG06': { state: 'Pahang', location: 'Cameron Highlands, Genting Highlands' },
  'PHG07': { state: 'Pahang', location: 'Bukit Fraser' },
  'KTN01': { state: 'Kelantan', location: 'Kota Bharu, Bachok, Pasir Puteh, Tumpat, Pasir Mas, Tanah Merah, Machang' },
  'KTN02': { state: 'Kelantan', location: 'Jeli, Kuala Krai' },
  'TRG01': { state: 'Terengganu', location: 'Kuala Terengganu, Marang, Kuala Nerus' },
  'TRG02': { state: 'Terengganu', location: 'Besut, Setiu' },
  'TRG03': { state: 'Terengganu', location: 'Hulu Terengganu' },
  'TRG04': { state: 'Terengganu', location: 'Dungun, Kemaman' },
  'NGS01': { state: 'Negeri Sembilan', location: 'Tampin, Jempol' },
  'NGS02': { state: 'Negeri Sembilan', location: 'Jelebu, Kuala Pilah, Port Dickson, Rembau, Seremban' },
  'NGS03': { state: 'Negeri Sembilan', location: 'Tinggi Negeri' },
  'MLK01': { state: 'Melaka', location: 'Seluruh Negeri' },
  'JHR01': { state: 'Johor', location: 'Pulau Aur, Pulau Pemanggil' },
  'JHR02': { state: 'Johor', location: 'Johor Bahru, Kota Tinggi, Mersing' },
  'JHR03': { state: 'Johor', location: 'Kluang, Pontian' },
  'JHR04': { state: 'Johor', location: 'Batu Pahat, Muar, Segamat, Gemas' },
  'JHR05': { state: 'Johor', location: 'Tangkak' },
  'SBH01': { state: 'Sabah', location: 'Bahagian Sandakan (Timur)' },
  'SBH02': { state: 'Sabah', location: 'Bahagian Tawau (Timur)' },
  'SBH03': { state: 'Sabah', location: 'Bahagian Kudat (Utara)' },
  'SBH04': { state: 'Sabah', location: 'Bahagian Pantai Barat' },
  'SBH05': { state: 'Sabah', location: 'Bahagian Pedalaman (Tengah)' },
  'SBH06': { state: 'Sabah', location: 'Zon Pantai Barat Selatan' },
  'SBH07': { state: 'Sabah', location: 'Gunung Kinabalu' },
  'SWK01': { state: 'Sarawak', location: 'Limbang, Lawas, Sundar, Trusan' },
  'SWK02': { state: 'Sarawak', location: 'Miri, Niah, Bekenu, Sibuti, Marudi' },
  'SWK03': { state: 'Sarawak', location: 'Pandan, Belaga, Suai, Tatau, Sebauh, Bintulu' },
  'SWK04': { state: 'Sarawak', location: 'Sibu, Mukah, Dalat, Song, Igan, Oya, Balingian, Kanowit, Kapit' },
  'SWK05': { state: 'Sarawak', location: 'Sarikei, Matu, Julau, Rajang, Daro, Bintangor, Belawai' },
  'SWK06': { state: 'Sarawak', location: 'Lubok Antu, Sri Aman, Roban, Debak, Kabong, Lingga, Engkilili, Betong, Spaoh, Pusa, Saratok' },
  'SWK07': { state: 'Sarawak', location: 'Serian, Simunjan, Samarahan, Sebuyau, Meludam' },
  'SWK08': { state: 'Sarawak', location: 'Kuching, Bau, Lundu, Sematan' },
  'SWK09': { state: 'Sarawak', location: 'Zon Khas (Kampung Patarikan)' },
};

/**
 * POST /api/location/resolve-zone
 * Convert coordinates to zone code with state/location info
 */
router.post('/resolve-zone', async (req, res) => {
  const { lat, lng } = req.body;

  if (!lat || !lng) {
    res.status(400).json({ error: 'Latitude and longitude required' });
    return;
  }

  try {
    const zone = getZoneFromCoordinates(parseFloat(lat), parseFloat(lng));
    const zoneInfo = ZONE_NAMES[zone] || { state: 'Unknown', location: 'Unknown' };

    res.json({
      zone,
      state: zoneInfo.state,
      location: zoneInfo.location,
      coordinates: { lat: parseFloat(lat), lng: parseFloat(lng) }
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

export default router;
