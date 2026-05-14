export interface ZoneEntry {
  zone: string;
  location: string;
}

export type MalaysianState =
  | 'Wilayah Persekutuan'
  | 'Perlis'
  | 'Kedah'
  | 'Pulau Pinang'
  | 'Perak'
  | 'Selangor'
  | 'Negeri Sembilan'
  | 'Melaka'
  | 'Johor'
  | 'Pahang'
  | 'Terengganu'
  | 'Kelantan'
  | 'Sabah'
  | 'Sarawak';

export const ZONES_BY_STATE: Record<MalaysianState, ZoneEntry[]> = {
  'Wilayah Persekutuan': [
    { zone: 'WLY01', location: 'Kuala Lumpur & Putrajaya' },
    { zone: 'WLY02', location: 'Labuan' },
  ],
  'Perlis': [
    { zone: 'PRL01', location: 'Kangar, Arau, Padang Besar' },
  ],
  'Kedah': [
    { zone: 'KDH01', location: 'Kota Setar, Kubang Pasu, Pokok Sena' },
    { zone: 'KDH02', location: 'Kuala Muda, Yan, Sik' },
    { zone: 'KDH03', location: 'Padang Terap, Sik' },
    { zone: 'KDH04', location: 'Baling' },
    { zone: 'KDH05', location: 'Bandar Baharu, Kulim' },
    { zone: 'KDH06', location: 'Langkawi' },
    { zone: 'KDH07', location: 'Puncak Gunung Jerai' },
  ],
  'Pulau Pinang': [
    { zone: 'PNG01', location: 'Seluruh Negeri Pulau Pinang' },
  ],
  'Perak': [
    { zone: 'PRK01', location: 'Tapah, Slim River, Tanjung Malim' },
    { zone: 'PRK02', location: 'Kuala Kangsar, Sg Siput, Ipoh, Batu Gajah, Kampar' },
    { zone: 'PRK03', location: 'Lenggong, Pengkalan Hulu, Grik' },
    { zone: 'PRK04', location: 'Temengor, Belum' },
    { zone: 'PRK05', location: 'Kg Gajah, Teluk Intan, Bagan Datuk, Seri Iskandar, Beruas, Parit, Lumut, Sitiawan, Pulau Pangkor' },
    { zone: 'PRK06', location: 'Selama, Taiping, Bagan Serai, Parit Buntar' },
    { zone: 'PRK07', location: 'Bukit Larut' },
  ],
  'Selangor': [
    { zone: 'SGR01', location: 'Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, S.Alam' },
    { zone: 'SGR02', location: 'Kuala Selangor, Sabak Bernam' },
    { zone: 'SGR03', location: 'Klang, Kuala Langat' },
  ],
  'Negeri Sembilan': [
    { zone: 'NGS01', location: 'Tampin, Jempol' },
    { zone: 'NGS02', location: 'Jelebu, Kuala Pilah, Rembau' },
    { zone: 'NGS03', location: 'Port Dickson, Seremban, Nilai' },
  ],
  'Melaka': [
    { zone: 'MLK01', location: 'Seluruh Negeri Melaka' },
  ],
  'Johor': [
    { zone: 'JHR01', location: 'Pulau Aur, Pulau Pemanggil' },
    { zone: 'JHR02', location: 'Johor Bahru, Pontian' },
    { zone: 'JHR03', location: 'Batu Pahat, Kluang, Kulai, Segamat, Mersing, Kota Tinggi' },
    { zone: 'JHR04', location: 'Muar' },
    { zone: 'JHR05', location: 'Tangkak' },
  ],
  'Pahang': [
    { zone: 'PHG01', location: 'Pulau Tioman' },
    { zone: 'PHG02', location: 'Kuantan, Pekan, Rompin, Muadzam Shah' },
    { zone: 'PHG03', location: 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka' },
    { zone: 'PHG04', location: 'Bentong, Raub, Lipis' },
    { zone: 'PHG05', location: 'Genting Highlands, Bukit Fraser, Cameron Highlands' },
    { zone: 'PHG06', location: 'Merapoh, Bertam, Lojing, Gua Musang' },
    { zone: 'PHG07', location: 'Balok, Kuala Pahang, Sungai Lembing, Gebeng, Tanjung Lumpur' },
  ],
  'Terengganu': [
    { zone: 'TRG01', location: 'Kuala Terengganu, Marang, Kuala Nerus' },
    { zone: 'TRG02', location: 'Besut, Setiu' },
    { zone: 'TRG03', location: 'Hulu Terengganu' },
    { zone: 'TRG04', location: 'Kemaman, Dungun' },
  ],
  'Kelantan': [
    { zone: 'KTN01', location: 'Bachok, Kota Bharu, Machang, Pasir Mas, Pasir Puteh, Tanah Merah, Tumpat, Kuala Krai, Mukim Chiku' },
    { zone: 'KTN02', location: 'Gua Musang' },
  ],
  'Sabah': [
    { zone: 'SBH01', location: 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan' },
    { zone: 'SBH02', location: 'Kudat, Kota Marudu, Pitas' },
    { zone: 'SBH03', location: 'Beluran, Sandakan, Kinabatangan' },
    { zone: 'SBH04', location: 'Lahad Datu, Semporna, Tawau, Kunak' },
    { zone: 'SBH05', location: 'Keningau, Tambunan, Nabawan' },
    { zone: 'SBH06', location: 'Sipitang, Tenom, Beaufort, Kuala Penyu, Membakut, Weston' },
    { zone: 'SBH07', location: 'Labuk, Sugut, Tongod, Pitas' },
  ],
  'Sarawak': [
    { zone: 'SWK01', location: 'Limbang, Lawas, Sundar, Trusan' },
    { zone: 'SWK02', location: 'Miri, Niah, Bekenu, Sibuti, Marudi' },
    { zone: 'SWK03', location: 'Pandan, Belaga, Suai' },
    { zone: 'SWK04', location: 'Bintulu, Tatau, Sebauh' },
    { zone: 'SWK05', location: 'Sibu, Mukah, Dalat, Song, Igan, Oya, Balingian, Kanowit, Kapit' },
    { zone: 'SWK06', location: 'Sarikei, Matu, Julau, Rajang, Daro, Belawai' },
    { zone: 'SWK07', location: 'Serian, Pandawan' },
    { zone: 'SWK08', location: 'Kuching, Bau, Lundu, Sematan' },
    { zone: 'SWK09', location: 'Sri Aman, Lubok Antu, Betong, Spaoh, Pusa, Saratok, Roban, Debak' },
  ],
};

export const ORDERED_STATES: MalaysianState[] = [
  'Wilayah Persekutuan',
  'Selangor',
  'Kuala Lumpur' as never, // handled via WP
  'Perak',
  'Kedah',
  'Pulau Pinang',
  'Perlis',
  'Negeri Sembilan',
  'Melaka',
  'Johor',
  'Pahang',
  'Terengganu',
  'Kelantan',
  'Sabah',
  'Sarawak',
].filter(s => s in ZONES_BY_STATE) as MalaysianState[];

export function findZoneEntry(zone: string): { state: MalaysianState; entry: ZoneEntry } | null {
  for (const [state, entries] of Object.entries(ZONES_BY_STATE) as [MalaysianState, ZoneEntry[]][]) {
    const entry = entries.find(e => e.zone === zone);
    if (entry) return { state, entry };
  }
  return null;
}
