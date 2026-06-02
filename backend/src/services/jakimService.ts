// [minLat, maxLat, minLng, maxLng, zoneCode] — specific zones ordered first
const ZONE_BOUNDS: [number, number, number, number, string][] = [
  [2.90, 3.30, 101.55, 101.80, 'WLY01'], // W.P. KL & Putrajaya
  [5.18, 5.45, 115.10, 115.35, 'WLY02'], // W.P. Labuan
  [6.10, 6.72, 99.95,  100.55, 'PRL01'], // Perlis
  [5.50, 6.72, 100.00, 101.10, 'KDH01'], // Kedah
  [5.00, 5.62, 100.10, 100.55, 'PNG01'], // Pulau Pinang
  [3.68, 5.80, 100.20, 101.65, 'PRK02'], // Perak
  [2.68, 3.90, 100.95, 101.95, 'SGR01'], // Selangor
  [2.38, 3.20, 101.65, 102.55, 'NGS01'], // Negeri Sembilan
  [1.98, 2.52, 101.85, 102.58, 'MLK01'], // Melaka
  [1.18, 2.72, 102.35, 104.45, 'JHR02'], // Johor
  [2.55, 4.65, 101.45, 103.65, 'PHG02'], // Pahang
  [3.78, 5.92, 102.45, 103.55, 'TRG01'], // Terengganu
  [4.55, 6.30, 101.45, 102.55, 'KTN01'], // Kelantan
  [3.95, 7.40, 114.95, 119.55, 'SBH05'], // Sabah
  [0.78, 5.05, 109.45, 115.95, 'SWK08'], // Sarawak
];

export const ZONE_META: Record<string, { state: string; name: string }> = {
  // Wilayah Persekutuan
  WLY01: { state: 'Wilayah Persekutuan', name: 'Kuala Lumpur & Putrajaya' },
  WLY02: { state: 'Wilayah Persekutuan', name: 'Labuan' },
  // Perlis
  PRL01: { state: 'Perlis', name: 'Kangar, Arau, Padang Besar' },
  // Kedah
  KDH01: { state: 'Kedah', name: 'Kota Setar, Kubang Pasu, Pokok Sena' },
  KDH02: { state: 'Kedah', name: 'Kuala Muda, Yan, Sik' },
  KDH03: { state: 'Kedah', name: 'Padang Terap, Sik' },
  KDH04: { state: 'Kedah', name: 'Baling' },
  KDH05: { state: 'Kedah', name: 'Bandar Baharu, Kulim' },
  KDH06: { state: 'Kedah', name: 'Langkawi' },
  KDH07: { state: 'Kedah', name: 'Puncak Gunung Jerai' },
  // Pulau Pinang
  PNG01: { state: 'Pulau Pinang', name: 'Seluruh Negeri Pulau Pinang' },
  // Perak
  PRK01: { state: 'Perak', name: 'Tapah, Slim River, Tanjung Malim' },
  PRK02: { state: 'Perak', name: 'Kuala Kangsar, Sg Siput, Ipoh, Batu Gajah, Kampar' },
  PRK03: { state: 'Perak', name: 'Lenggong, Pengkalan Hulu, Grik' },
  PRK04: { state: 'Perak', name: 'Temengor, Belum' },
  PRK05: { state: 'Perak', name: 'Kg Gajah, Teluk Intan, Bagan Datuk, Seri Iskandar, Beruas, Parit, Lumut, Sitiawan, Pulau Pangkor' },
  PRK06: { state: 'Perak', name: 'Selama, Taiping, Bagan Serai, Parit Buntar' },
  PRK07: { state: 'Perak', name: 'Bukit Larut' },
  // Selangor
  SGR01: { state: 'Selangor', name: 'Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, S.Alam' },
  SGR02: { state: 'Selangor', name: 'Kuala Selangor, Sabak Bernam' },
  SGR03: { state: 'Selangor', name: 'Klang, Kuala Langat' },
  // Negeri Sembilan
  NGS01: { state: 'Negeri Sembilan', name: 'Tampin, Jempol' },
  NGS02: { state: 'Negeri Sembilan', name: 'Jelebu, Kuala Pilah, Rembau' },
  NGS03: { state: 'Negeri Sembilan', name: 'Port Dickson, Seremban, Nilai' },
  // Melaka
  MLK01: { state: 'Melaka', name: 'Seluruh Negeri Melaka' },
  // Johor
  JHR01: { state: 'Johor', name: 'Pulau Aur, Pulau Pemanggil' },
  JHR02: { state: 'Johor', name: 'Johor Bahru, Pontian' },
  JHR03: { state: 'Johor', name: 'Batu Pahat, Kluang, Kulai, Segamat, Mersing, Kota Tinggi' },
  JHR04: { state: 'Johor', name: 'Muar' },
  JHR05: { state: 'Johor', name: 'Tangkak' },
  // Pahang
  PHG01: { state: 'Pahang', name: 'Pulau Tioman' },
  PHG02: { state: 'Pahang', name: 'Kuantan, Pekan, Rompin, Muadzam Shah' },
  PHG03: { state: 'Pahang', name: 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka' },
  PHG04: { state: 'Pahang', name: 'Bentong, Raub, Lipis' },
  PHG05: { state: 'Pahang', name: 'Genting Highlands, Bukit Fraser, Cameron Highlands' },
  PHG06: { state: 'Pahang', name: 'Merapoh, Bertam, Lojing, Gua Musang' },
  PHG07: { state: 'Pahang', name: 'Balok, Kuala Pahang, Sungai Lembing, Gebeng, Tanjung Lumpur' },
  // Terengganu
  TRG01: { state: 'Terengganu', name: 'Kuala Terengganu, Marang, Kuala Nerus' },
  TRG02: { state: 'Terengganu', name: 'Besut, Setiu' },
  TRG03: { state: 'Terengganu', name: 'Hulu Terengganu' },
  TRG04: { state: 'Terengganu', name: 'Kemaman, Dungun' },
  // Kelantan
  KTN01: { state: 'Kelantan', name: 'Bachok, Kota Bharu, Machang, Pasir Mas, Pasir Puteh, Tanah Merah, Tumpat, Kuala Krai, Mukim Chiku' },
  KTN02: { state: 'Kelantan', name: 'Gua Musang' },
  // Sabah
  SBH01: { state: 'Sabah', name: 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan' },
  SBH02: { state: 'Sabah', name: 'Kudat, Kota Marudu, Pitas' },
  SBH03: { state: 'Sabah', name: 'Beluran, Sandakan, Kinabatangan' },
  SBH04: { state: 'Sabah', name: 'Lahad Datu, Semporna, Tawau, Kunak' },
  SBH05: { state: 'Sabah', name: 'Keningau, Tambunan, Nabawan' },
  SBH06: { state: 'Sabah', name: 'Sipitang, Tenom, Beaufort, Kuala Penyu, Membakut, Weston' },
  SBH07: { state: 'Sabah', name: 'Labuk, Sugut, Tongod, Pitas' },
  // Sarawak
  SWK01: { state: 'Sarawak', name: 'Limbang, Lawas, Sundar, Trusan' },
  SWK02: { state: 'Sarawak', name: 'Miri, Niah, Bekenu, Sibuti, Marudi' },
  SWK03: { state: 'Sarawak', name: 'Pandan, Belaga, Suai' },
  SWK04: { state: 'Sarawak', name: 'Bintulu, Tatau, Sebauh' },
  SWK05: { state: 'Sarawak', name: 'Sibu, Mukah, Dalat, Song, Igan, Oya, Balingian, Kanowit, Kapit' },
  SWK06: { state: 'Sarawak', name: 'Sarikei, Matu, Julau, Rajang, Daro, Belawai' },
  SWK07: { state: 'Sarawak', name: 'Serian, Pandawan' },
  SWK08: { state: 'Sarawak', name: 'Kuching, Bau, Lundu, Sematan' },
  SWK09: { state: 'Sarawak', name: 'Sri Aman, Lubok Antu, Betong, Spaoh, Pusa, Saratok, Roban, Debak' },
};

export const getZoneFromCoordinates = (latitude: number, longitude: number): string => {
  if (isNaN(latitude) || isNaN(longitude)) return 'WLY01';

  for (const [minLat, maxLat, minLng, maxLng, zone] of ZONE_BOUNDS) {
    if (latitude >= minLat && latitude <= maxLat && longitude >= minLng && longitude <= maxLng) {
      return zone;
    }
  }

  return 'WLY01';
};
