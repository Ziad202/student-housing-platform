const { categories } = require('./models/Property');
const galleries = require('./property-galleries.json');

const listings = [
  {
    slug: 'flex-01', name: 'The Tramline Room', area: 'Shatby', category: 'Flex',
    rate: 240, bookingUnit: 'room', capacity: 2, policy: 'Male', lat: 31.2072, lng: 29.9168,
    amenities: ['Wi‑Fi', 'Study desk', 'Fan'], beds: 'Two single beds', photo: 'room',
    description: 'A simple twin room near the Shatby tram stop, with two desks and a shared kitchen. A practical base for early lectures and late study sessions.',
  },
  {
    slug: 'flex-02', name: 'The Corner Study', area: 'Azarita', category: 'Flex',
    rate: 210, bookingUnit: 'room', capacity: 1, policy: 'Female', lat: 31.2027, lng: 29.9105,
    amenities: ['Wi‑Fi', 'Study desk', 'Kitchen'], beds: 'One single bed', photo: 'desk',
    description: 'A private single room with a full-sized desk on a residential street in Azarita. Residents share a kitchen for simple meals.',
  },
  {
    slug: 'flex-03', name: 'Stanley Twin', area: 'Stanley', category: 'Flex',
    rate: 290, bookingUnit: 'room', capacity: 2, policy: 'Female', lat: 31.2348, lng: 29.9488,
    amenities: ['Wi‑Fi', 'Laundry', 'Air conditioning'], beds: 'Two single beds', photo: 'sunroom',
    description: 'A bright twin room in an apartment near the Stanley tram stop. The apartment has shared laundry and a sitting area.',
  },
  {
    slug: 'flex-04', name: 'Project Night Flat', area: 'Cleopatra', category: 'Flex',
    rate: 430, bookingUnit: 'apartment', capacity: 4, policy: 'Male', lat: 31.2255, lng: 29.9331,
    amenities: ['Wi‑Fi', 'Study desk', 'Kitchen'], beds: 'Four single beds', photo: 'living',
    description: 'A whole apartment for a small group during a project week. The dining table doubles as a shared workspace.',
  },
  {
    slug: 'flex-05', name: 'The Quiet Bunk', area: 'Ibrahimia', category: 'Flex',
    rate: 140, bookingUnit: 'bed', capacity: 1, policy: 'Male', lat: 31.2141, lng: 29.9293,
    amenities: ['Wi‑Fi', 'Fan'], beds: 'One bed in a shared room', photo: 'room', available: false,
    description: 'A budget bed in a quiet shared apartment, suited to quick overnight stays. A shelf and bedside outlet are provided.',
  },
  {
    slug: 'residence-01', name: 'Ibrahimia Study Flat', area: 'Ibrahimia', category: 'Residence',
    rate: 4900, bookingUnit: 'apartment', capacity: 3, policy: 'Female', lat: 31.2165, lng: 29.9275,
    amenities: ['Wi‑Fi', 'Study desk', 'Kitchen', 'Laundry'], beds: 'Three single beds', photo: 'living', fee: 350,
    description: 'A semester flat for up to three students, with a shared study table, functional kitchen and washing machine.',
  },
  {
    slug: 'residence-02', name: 'The Sporting Twin', area: 'Sporting', category: 'Residence',
    rate: 3100, bookingUnit: 'room', capacity: 2, policy: 'Male', lat: 31.2218, lng: 29.9366,
    amenities: ['Wi‑Fi', 'Study desk', 'Laundry'], beds: 'Two single beds', photo: 'room', fee: 200,
    description: 'A twin room for a longer stay close to the tram. The apartment includes a communal laundry area and two study desks.',
  },
  {
    slug: 'residence-03', name: 'The Window Desk', area: 'Gleem', category: 'Residence',
    rate: 2750, bookingUnit: 'room', capacity: 1, policy: 'Female', lat: 31.2398, lng: 29.9583,
    amenities: ['Wi‑Fi', 'Study desk', 'Fan'], beds: 'One single bed', photo: 'desk',
    description: 'A private single room with a desk by the window. Shared spaces include a kitchen and a small sitting area.',
  },
  {
    slug: 'residence-04', name: 'Sidi Gaber Shared Home', area: 'Sidi Gaber', category: 'Residence',
    rate: 1750, bookingUnit: 'bed', capacity: 1, policy: 'Female', lat: 31.2198, lng: 29.9428,
    amenities: ['Wi‑Fi', 'Kitchen', 'Laundry'], beds: 'One bed in a shared room', photo: 'sunroom',
    description: 'A semester bed in a shared room within walking distance of Sidi Gaber station. A kitchen and laundry are available to residents.',
  },
  {
    slug: 'residence-05', name: 'The Roushdy Apartment', area: 'Roushdy', category: 'Residence',
    rate: 5800, bookingUnit: 'apartment', capacity: 4, policy: 'Male', lat: 31.2318, lng: 29.9454,
    amenities: ['Wi‑Fi', 'Kitchen', 'Air conditioning'], beds: 'Four single beds', photo: 'living', fee: 300,
    description: 'A private two-bedroom apartment for a group sharing monthly rent, with a compact kitchen and a lounge for working together.',
  },
];

const image = (name) => ({ src: `/assets/photos/${name}.jpg`, srcSet: '' });
const legacyGalleries = new Map(listings.map(({ slug, photo }) => [
  slug, [image(photo), image(photo === 'living' ? 'desk' : 'living')],
]));

const seedListings = listings.map(({ photo, ...listing }) => ({
  available: true,
  fee: 0,
  ...listing,
  rateUnit: categories[listing.category],
  feeLabel: listing.fee ? 'One-time preparation fee' : '',
  images: galleries[listing.slug],
  rules: ['Quiet hours after 10 pm', 'No smoking indoors'],
  kitchen: listing.bookingUnit === 'apartment' ? 'Private kitchen' : 'Shared kitchen',
  bathroom: listing.bookingUnit === 'apartment' ? 'Private bathroom' : 'Shared bathroom',
  privacy: { room: 'Private room', bed: 'Shared room', apartment: 'Entire apartment' }[listing.bookingUnit],
}));

module.exports = { listings: seedListings, legacyGalleries };
