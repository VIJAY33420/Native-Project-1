const crypto = require('crypto');
const connectDB = require('../config/db');
const User = require('../models/User');
const OrganizerProfile = require('../models/OrganizerProfile');
const Category = require('../models/Category');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const Wishlist = require('../models/Wishlist');
const Notification = require('../models/Notification');
const { signTicketPayload, generateQrDataUrl } = require('../services/qrService');

const CATEGORIES = [
  {
    name: 'Music',
    slug: 'music',
    description: 'Chamber recitals, acoustic evenings, and bespoke vinyl salons.',
    icon: 'musical-notes-outline',
    displayOrder: 1,
  },
  {
    name: 'Concerts',
    slug: 'concerts',
    description: 'Grand symphonic performances and headliner amphitheatre nights.',
    icon: 'mic-outline',
    displayOrder: 2,
  },
  {
    name: 'Workshops',
    slug: 'workshops',
    description: 'Intimate masterclasses led by acclaimed artisans and thinkers.',
    icon: 'compass-outline',
    displayOrder: 3,
  },
  {
    name: 'Sports',
    slug: 'sports',
    description: 'Polo classics, regattas, and private golf invitationals.',
    icon: 'trophy-outline',
    displayOrder: 4,
  },
  {
    name: 'Festivals',
    slug: 'festivals',
    description: 'Heritage celebrations, literary gatherings, and seasonal soirées.',
    icon: 'sparkles-outline',
    displayOrder: 5,
  },
  {
    name: 'Networking',
    slug: 'networking',
    description: 'Private members’ salon dinners and founders’ roundtables.',
    icon: 'wine-outline',
    displayOrder: 6,
  },
  {
    name: 'Technology',
    slug: 'technology',
    description: 'Executive summits on AI, design, and frontier engineering.',
    icon: 'hardware-chip-outline',
    displayOrder: 7,
  },
  {
    name: 'Art & Culture',
    slug: 'art-culture',
    description: 'Private gallery previews, curatorial walks, and architecture tours.',
    icon: 'color-palette-outline',
    displayOrder: 8,
  },
];

const REGULAR_USERS = [
  { name: 'Aarav Singhania', email: 'aarav@eventsphere.in', phone: '+91 98201 11001', city: 'Mumbai', interests: ['Music', 'Networking', 'Art & Culture'] },
  { name: 'Meera Kapoor', email: 'meera@eventsphere.in', phone: '+91 98201 11002', city: 'New Delhi', interests: ['Art & Culture', 'Workshops', 'Festivals'] },
  { name: 'Rohan Malhotra', email: 'rohan@eventsphere.in', phone: '+91 98201 11003', city: 'Bengaluru', interests: ['Technology', 'Networking', 'Concerts'] },
  { name: 'Ananya Oberoi', email: 'ananya@eventsphere.in', phone: '+91 98201 11004', city: 'Mumbai', interests: ['Concerts', 'Music', 'Sports'] },
  { name: 'Vikramaditya Rao', email: 'vikram@eventsphere.in', phone: '+91 98201 11005', city: 'Hyderabad', interests: ['Sports', 'Networking', 'Technology'] },
  { name: 'Tara Deshmukh', email: 'tara@eventsphere.in', phone: '+91 98201 11006', city: 'Pune', interests: ['Workshops', 'Art & Culture', 'Music'] },
  { name: 'Kabir Bedi', email: 'kabir@eventsphere.in', phone: '+91 98201 11007', city: 'New Delhi', interests: ['Festivals', 'Concerts', 'Networking'] },
  { name: 'Naina Chatterjee', email: 'naina@eventsphere.in', phone: '+91 98201 11008', city: 'Kolkata', interests: ['Art & Culture', 'Music', 'Festivals'] },
  { name: 'Devraj Rathore', email: 'devraj@eventsphere.in', phone: '+91 98201 11009', city: 'Jaipur', interests: ['Sports', 'Festivals', 'Art & Culture'] },
  { name: 'Ishita Menon', email: 'ishita@eventsphere.in', phone: '+91 98201 11010', city: 'Bengaluru', interests: ['Technology', 'Workshops', 'Music'] },
];

const ORGANIZERS = [
  {
    name: 'Eleanor Vance',
    email: 'organizer@eventsphere.in',
    phone: '+91 98200 22001',
    city: 'Mumbai',
    organizationName: 'Maison Heritage Events',
    tagline: 'Private Salons, Chamber Nights & Architectural Galas',
    bio: 'Maison Heritage curates black-tie cultural soirées, heritage jazz recitals, and private patronage evenings across India’s finest estates.',
  },
  {
    name: 'Siddharth Birla',
    email: 'atelier@eventsphere.in',
    phone: '+91 98200 22002',
    city: 'Bengaluru',
    organizationName: 'Atelier Lumière Curations',
    tagline: 'Thought Leadership, Design & Frontier Summits',
    bio: 'Atelier Lumière convenes founders, architects, and technologists in intimate heritage settings.',
  },
  {
    name: 'Maharani Gayatri Guild',
    email: 'crown@eventsphere.in',
    phone: '+91 98200 22003',
    city: 'New Delhi',
    organizationName: 'Royal Pavilion Society',
    tagline: 'Equestrian Classics, Fine Arts & Patron Galas',
    bio: 'Stewards of classical festivals, polo invitationals, and curated gallery retrospectives.',
  },
];

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(19, 30, 0, 0);
  return d;
};

const buildEvents = (orgUsers, orgProfiles) => [
  {
    title: 'The Grand Jazz Evening',
    subtitle: 'Candlelit Quartet & Vintage Tasting at the Taj Ballroom',
    description:
      'Step into an intimate world of brass, velvet acoustics, and timeless hospitality. Featuring a seven-piece international jazz ensemble performing classic standards alongside curated single-estate pours in a chandelier-lit heritage ballroom.',
    category: 'Music',
    organizer: orgUsers[0]._id,
    organizerProfile: orgProfiles[0]._id,
    coverImage: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(12),
    time: '20:00',
    venue: {
      name: 'The Crystal Ballroom, Taj Mahal Palace',
      address: 'Apollo Bunder, Colaba',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.9217,
      longitude: 72.8332,
    },
    highlights: [
      'Seven-piece international jazz quartet live on stage',
      'Private terrace reception with artisanal canapés',
      'Signed vinyl keepsake for VIP Salon guests',
    ],
    schedule: [
      { time: '19:30', title: 'Champagne Reception', description: 'Welcome on the sea-facing terrace.' },
      { time: '20:30', title: 'First Act — Velvet Brass', description: 'Classic Blue Note repertoire.' },
      { time: '22:00', title: 'Encore & Nightcap Salon', description: 'Acoustic trio in the lounge.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Balcony gallery seating', price: 2500, totalQuantity: 100, availableQuantity: 82, soldQuantity: 18, perks: ['Gallery seating', 'Welcome refreshment'] },
      { name: 'Standard', description: 'Main floor table seating', price: 4500, totalQuantity: 80, availableQuantity: 54, soldQuantity: 26, perks: ['Main floor seating', 'Artisanal hors d’oeuvres'] },
      { name: 'Premium', description: 'Front-row crescent table', price: 7500, totalQuantity: 40, availableQuantity: 25, soldQuantity: 15, perks: ['Front-row view', 'Sommelier pairing'] },
      { name: 'VIP', description: 'Private box & artist meet-and-greet', price: 12000, totalQuantity: 20, availableQuantity: 12, soldQuantity: 8, perks: ['Private box', 'Signed vinyl', 'Chauffeur drop-off'] },
    ],
    eventType: 'VIP Gala',
    dressCode: 'Black Tie Optional',
    isFeatured: true,
    isTrending: true,
    popularityScore: 980,
    tags: ['jazz', 'luxury', 'mumbai', 'gala'],
  },
  {
    title: 'Midnight Music Festival',
    subtitle: 'Open-Air Symphony & Electronic Soundscapes Under the Stars',
    description:
      'An overnight sonic odyssey set within manicured estate lawns. Blending neo-classical strings with downtempo ambient sets beneath bespoke architectural lighting.',
    category: 'Concerts',
    organizer: orgUsers[0]._id,
    organizerProfile: orgProfiles[0]._id,
    coverImage: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(18),
    time: '21:00',
    venue: {
      name: 'Royal Western Turf Grounds',
      address: 'Mahalaxmi Racecourse Estate',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.9826,
      longitude: 72.8189,
    },
    highlights: [
      'Spatial surround sound installation across the lawns',
      'Curated midnight supper pavilions',
      'Private VIP cabanas with dedicated concierge',
    ],
    schedule: [
      { time: '21:00', title: 'Gates & Courtyard Aperitif', description: 'Ambient strings welcome guests.' },
      { time: '22:30', title: 'Main Stage Headline Set', description: 'Orchestral electronic ensemble.' },
      { time: '00:30', title: 'Midnight Resonance', description: 'Late-night vinyl & lantern pavilion.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Lawn promenade access', price: 1999, totalQuantity: 300, availableQuantity: 220, soldQuantity: 80, perks: ['Lawn access', 'Food pavilion entry'] },
      { name: 'Standard', description: 'Elevated deck access', price: 3800, totalQuantity: 150, availableQuantity: 102, soldQuantity: 48, perks: ['Elevated viewing deck', 'Express lane'] },
      { name: 'VIP', description: 'Private cabana lounge', price: 9500, totalQuantity: 30, availableQuantity: 16, soldQuantity: 14, perks: ['Private lounge', 'Dedicated butler', 'Valet'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Evening Chic',
    isFeatured: true,
    isTrending: true,
    popularityScore: 950,
    tags: ['festival', 'concert', 'night', 'mumbai'],
  },
  {
    title: 'Luxury Networking Gala',
    subtitle: 'Annual Patrons & Private Club Conversazione',
    description:
      'An invitation-styled black-tie dinner bringing together family offices, cultural patrons, and design directors for unhurried conversation over a five-course heritage menu.',
    category: 'Networking',
    organizer: orgUsers[2]._id,
    organizerProfile: orgProfiles[2]._id,
    coverImage: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(9),
    time: '19:30',
    venue: {
      name: 'The Imperial Verandah',
      address: 'Janpath Lane, Connaught Place',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      latitude: 28.6256,
      longitude: 77.2188,
    },
    highlights: [
      'Five-course curated tasting menu',
      'Fireside dialogue with three industry laureates',
      'Private members’ lounge access post-dinner',
    ],
    schedule: [
      { time: '19:30', title: 'Verandah Cocktails', description: 'Meet fellow patrons in the courtyard.' },
      { time: '20:30', title: 'Seated Gala Supper', description: 'Five-course seasonal menu.' },
    ],
    ticketTiers: [
      { name: 'Standard', description: 'Gala dinner seat', price: 6500, totalQuantity: 80, availableQuantity: 45, soldQuantity: 35, perks: ['Five-course dinner', 'Networking directory'] },
      { name: 'VIP', description: 'Head table & private salon', price: 14000, totalQuantity: 24, availableQuantity: 10, soldQuantity: 14, perks: ['Head table seating', 'Private salon', 'Chauffeur service'] },
    ],
    eventType: 'Private Club',
    dressCode: 'Black Tie',
    isFeatured: true,
    isTrending: true,
    popularityScore: 920,
    tags: ['networking', 'gala', 'delhi', 'private-club'],
  },
  {
    title: 'Startup Founders Meetup',
    subtitle: 'Fireside Roundtables for Series A–C Builders & Angels',
    description:
      'A candid, off-the-record morning of peer roundtables, capital strategy briefings, and architectural coffee tastings designed exclusively for operating founders and active investors.',
    category: 'Networking',
    organizer: orgUsers[1]._id,
    organizerProfile: orgProfiles[1]._id,
    coverImage: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(6),
    time: '09:30',
    venue: {
      name: 'The Quorum Club',
      address: 'Lavelle Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      latitude: 12.9716,
      longitude: 77.5946,
    },
    highlights: [
      'Chatham House Rule roundtables',
      '1-on-1 curated LP and founder introductions',
      'Artisanal single-origin brunch spread',
    ],
    schedule: [
      { time: '09:30', title: 'Espresso & Introductions', description: 'Curated table seating.' },
      { time: '10:30', title: 'Capital & Scale Briefing', description: 'Interactive keynote.' },
    ],
    ticketTiers: [
      { name: 'Standard', description: 'Founder pass', price: 2200, totalQuantity: 90, availableQuantity: 60, soldQuantity: 30, perks: ['All roundtables', 'Brunch included'] },
      { name: 'Premium', description: 'Investor & LP lounge pass', price: 4900, totalQuantity: 35, availableQuantity: 20, soldQuantity: 15, perks: ['Curated 1-on-1s', 'Private lounge'] },
    ],
    eventType: 'Private Club',
    dressCode: 'Smart Business',
    isFeatured: false,
    isTrending: true,
    popularityScore: 860,
    tags: ['founders', 'startup', 'bengaluru'],
  },
  {
    title: 'Modern Art Exhibition',
    subtitle: 'Private Evening Preview: Gold Leaf & Brutalist Form',
    description:
      'An exclusive after-hours viewing of forty commissioned mixed-media works exploring architectural heritage, accompanied by a guided curatorial walk and string quartet.',
    category: 'Art & Culture',
    organizer: orgUsers[0]._id,
    organizerProfile: orgProfiles[0]._id,
    coverImage: 'https://images.unsplash.com/photo-1531243269054-5ebf6f34081e?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(14),
    time: '18:30',
    venue: {
      name: 'Jehangir Terrace Gallery',
      address: 'Kala Ghoda Precinct',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.9277,
      longitude: 72.8318,
    },
    highlights: [
      'Curator-led private gallery tour',
      'Collector catalogue hardcover edition',
      'Live chamber cello accompaniment',
    ],
    schedule: [
      { time: '18:30', title: 'Gallery Doors Open', description: 'Private viewing with champagne.' },
      { time: '19:30', title: 'Curatorial Walkthrough', description: 'Meet the exhibiting artists.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Evening gallery entry', price: 1200, totalQuantity: 120, availableQuantity: 95, soldQuantity: 25, perks: ['Gallery entry', 'Digital guide'] },
      { name: 'VIP', description: 'Collector preview & hardcover book', price: 4200, totalQuantity: 30, availableQuantity: 18, soldQuantity: 12, perks: ['Private tour', 'Signed hardcover catalogue'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Gallery Chic',
    isFeatured: true,
    isTrending: false,
    popularityScore: 840,
    tags: ['art', 'gallery', 'exhibition', 'mumbai'],
  },
  {
    title: 'Tech Innovation Summit',
    subtitle: 'Applied Intelligence, Robotics & Craftsmanship in Software',
    description:
      'A high-signal two-stage executive forum featuring chief architects, research leads, and design directors sharing practical breakthroughs in systems and AI.',
    category: 'Technology',
    organizer: orgUsers[1]._id,
    organizerProfile: orgProfiles[1]._id,
    coverImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(22),
    time: '10:00',
    venue: {
      name: 'The Leela Palace Convention Pavilion',
      address: 'HAL Old Airport Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      latitude: 12.9606,
      longitude: 77.6484,
    },
    highlights: [
      '16 technical keynotes & live architecture demos',
      'Executive lunch & speaker Q&A salons',
      'Curated hardware & AI showcase hall',
    ],
    schedule: [
      { time: '10:00', title: 'Opening Keynote', description: 'The next decade of intelligent systems.' },
      { time: '13:00', title: 'Executive Luncheon', description: 'Seated networking lunch.' },
      { time: '15:30', title: 'Design & Latency Panel', description: 'Crafting responsive products.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Full-day conference access', price: 3200, totalQuantity: 250, availableQuantity: 180, soldQuantity: 70, perks: ['All keynotes', 'Expo hall'] },
      { name: 'Premium', description: 'Priority seating & lunch', price: 6400, totalQuantity: 80, availableQuantity: 52, soldQuantity: 28, perks: ['Priority seating', 'Executive lunch'] },
      { name: 'VIP', description: 'Speaker dinner & private lounge', price: 11500, totalQuantity: 25, availableQuantity: 15, soldQuantity: 10, perks: ['Speaker dinner', 'Private concierge'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Smart Casual',
    isFeatured: false,
    isTrending: true,
    popularityScore: 890,
    tags: ['tech', 'ai', 'summit', 'bengaluru'],
  },
  {
    title: 'Weekend Photography Workshop',
    subtitle: 'Medium Format Portraiture & Natural Light Atelier',
    description:
      'Spend a focused Saturday morning mastering editorial composition, natural shadow play, and timeless film aesthetics with acclaimed portraitist Arjun Menon.',
    category: 'Workshops',
    organizer: orgUsers[1]._id,
    organizerProfile: orgProfiles[1]._id,
    coverImage: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(10),
    time: '09:00',
    venue: {
      name: 'Heritage Haveli Courtyard',
      address: 'Koregaon Park Lane 6',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.5362,
      longitude: 73.894,
    },
    highlights: [
      'Hands-on shooting with Leica & Hasselblad rigs',
      'Live tethered critique session',
      'High tea in the courtyard garden',
    ],
    schedule: [
      { time: '09:00', title: 'Light & Lens Theory', description: 'Morning coffee & equipment setup.' },
      { time: '11:00', title: 'Editorial Portrait Shoot', description: 'Guided outdoor practice.' },
    ],
    ticketTiers: [
      { name: 'Standard', description: 'Full workshop seat', price: 2800, totalQuantity: 25, availableQuantity: 14, soldQuantity: 11, perks: ['4-hour workshop', 'High tea'] },
      { name: 'Premium', description: 'Includes 1-on-1 portfolio review', price: 4500, totalQuantity: 10, availableQuantity: 6, soldQuantity: 4, perks: ['Portfolio critique', 'Print take-home'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Relaxed Linen',
    isFeatured: false,
    isTrending: false,
    popularityScore: 760,
    tags: ['photography', 'workshop', 'pune'],
  },
  {
    title: 'Cultural Heritage Festival',
    subtitle: 'Lanterns, Classical Dance & Royal Courtyard Gastronomy',
    description:
      'A three-hour twilight celebration honoring regional textiles, classical sitar-tabla duets, and slow-cooked heirloom recipes in a 19th-century sandstone palace courtyard.',
    category: 'Festivals',
    organizer: orgUsers[2]._id,
    organizerProfile: orgProfiles[2]._id,
    coverImage: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(25),
    time: '18:00',
    venue: {
      name: 'Rambagh Sandstone Courtyard',
      address: 'Bhawani Singh Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      latitude: 26.8982,
      longitude: 75.8082,
    },
    highlights: [
      'Candlelit palace courtyard ambience',
      'Live classical recitals & textile artisans',
      'Royal Rajasthani heritage feast',
    ],
    schedule: [
      { time: '18:00', title: 'Courtyard Illumination', description: 'Welcome garlands & folk flute.' },
      { time: '19:30', title: 'Classical Recital', description: 'Maestro sitar & kathak ensemble.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Courtyard promenade pass', price: 2400, totalQuantity: 180, availableQuantity: 130, soldQuantity: 50, perks: ['Festival entry', 'Welcome tea'] },
      { name: 'VIP', description: 'Royal pavilion & heirloom dinner', price: 8500, totalQuantity: 40, availableQuantity: 22, soldQuantity: 18, perks: ['Pavilion seating', 'Seven-course royal dinner'] },
    ],
    eventType: 'VIP Gala',
    dressCode: 'Traditional Heritage / Formal',
    isFeatured: true,
    isTrending: true,
    popularityScore: 910,
    tags: ['heritage', 'festival', 'jaipur'],
  },
  {
    title: 'Fitness & Wellness Expo',
    subtitle: 'Longevity Science, Sound Baths & Botanical Nutrition',
    description:
      'A serene restorative retreat blending evidence-based longevity diagnostics, guided breathwork, and mindful movement sessions in lush botanical grounds.',
    category: 'Workshops',
    organizer: orgUsers[1]._id,
    organizerProfile: orgProfiles[1]._id,
    coverImage: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(16),
    time: '07:30',
    venue: {
      name: 'Lodhi Botanical Gardens Pavilion',
      address: 'Lodhi Road',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      latitude: 28.5931,
      longitude: 77.2197,
    },
    highlights: [
      'Sunrise sound-bath meditation',
      'Longevity & recovery panel with sports physicians',
      'Cold-pressed botanical elixir bar',
    ],
    schedule: [
      { time: '07:30', title: 'Sunrise Breathwork', description: 'Guided outdoor session.' },
      { time: '09:30', title: 'Longevity Forum', description: 'Interactive wellness panels.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Full-day wellness pass', price: 1500, totalQuantity: 150, availableQuantity: 112, soldQuantity: 38, perks: ['All sessions', 'Elixir bar'] },
      { name: 'Premium', description: 'Includes private biometric consult', price: 3600, totalQuantity: 40, availableQuantity: 27, soldQuantity: 13, perks: ['Biometric consult', 'Organic brunch'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Athletic / Resort Wear',
    isFeatured: false,
    isTrending: false,
    popularityScore: 780,
    tags: ['wellness', 'fitness', 'delhi'],
  },
  {
    title: 'Acoustic Nights',
    subtitle: 'Unplugged Strings & Candlelight Songwriters Circle',
    description:
      'Three acclaimed independent singer-songwriters share stripped-back arrangements and stories behind their compositions in an intimate wood-panelled conservatory.',
    category: 'Music',
    organizer: orgUsers[0]._id,
    organizerProfile: orgProfiles[0]._id,
    coverImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(8),
    time: '20:00',
    venue: {
      name: 'Royal Opera House Conservatory',
      address: 'Charni Road, Girgaon',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.9565,
      longitude: 72.8152,
    },
    highlights: [
      'Purely acoustic performance without amplification',
      'Historic 1916 opera house acoustics',
      'Post-show coffee & artist conversation',
    ],
    schedule: [
      { time: '20:00', title: 'Doors & Programme Notes', description: 'Settle into velvet seating.' },
      { time: '20:30', title: 'Songwriters in the Round', description: '90-minute uninterrupted recital.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Upper circle seat', price: 1400, totalQuantity: 120, availableQuantity: 74, soldQuantity: 46, perks: ['Upper circle seat'] },
      { name: 'Standard', description: 'Stalls orchestral seat', price: 2400, totalQuantity: 90, availableQuantity: 55, soldQuantity: 35, perks: ['Orchestra stalls', 'Printed lyric booklet'] },
      { name: 'Premium', description: 'Royal Box seat', price: 4200, totalQuantity: 20, availableQuantity: 10, soldQuantity: 10, perks: ['Royal box', 'Artist meet & greet'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Smart Evening',
    isFeatured: false,
    isTrending: true,
    popularityScore: 875,
    tags: ['acoustic', 'music', 'opera-house', 'mumbai'],
  },
  {
    title: 'Royal Polo Invitational',
    subtitle: 'Chukkers, Tailored Picnic Lawns & Championship Trophy',
    description:
      'An afternoon of high-goal equestrian polo played on heritage turf, complete with marquee hospitality, vintage motorcar display, and traditional divot-stomping.',
    category: 'Sports',
    organizer: orgUsers[2]._id,
    organizerProfile: orgProfiles[2]._id,
    coverImage: 'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(20),
    time: '15:30',
    venue: {
      name: 'Jaipur Polo Grounds',
      address: 'Bhawani Singh Marg',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      latitude: 26.899,
      longitude: 75.805,
    },
    highlights: [
      'Championship 12-goal exhibition match',
      'Classic Rolls-Royce & Bentley paddock display',
      'Afternoon high tea inside the Members’ Marquee',
    ],
    schedule: [
      { time: '15:30', title: 'Paddock Arrival & Tea', description: 'Vintage car showcase.' },
      { time: '16:15', title: 'Championship Chukkers', description: 'Four chukkers of classic polo.' },
    ],
    ticketTiers: [
      { name: 'Standard', description: 'Lawn picnic enclosure', price: 3000, totalQuantity: 200, availableQuantity: 150, soldQuantity: 50, perks: ['Enclosure access', 'Welcome tea'] },
      { name: 'VIP', description: 'Members’ Marquee pavilion', price: 9000, totalQuantity: 50, availableQuantity: 32, soldQuantity: 18, perks: ['Marquee dining', 'Trophy terrace'] },
    ],
    eventType: 'Private Club',
    dressCode: 'Linen Suit & Panamas',
    isFeatured: false,
    isTrending: true,
    popularityScore: 850,
    tags: ['polo', 'sports', 'jaipur'],
  },
  {
    title: 'Symphony Under the Columns',
    subtitle: '70-Piece Philharmonic Performing Mahler & Film Classics',
    description:
      'Experience the majesty of a full philharmonic orchestra performing romantic symphonic movements inside an iconic neoclassical colonnade.',
    category: 'Concerts',
    organizer: orgUsers[0]._id,
    organizerProfile: orgProfiles[0]._id,
    coverImage: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(28),
    time: '19:00',
    venue: {
      name: 'Asiatic Society Steps',
      address: 'Horniman Circle, Fort',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.9322,
      longitude: 72.8336,
    },
    highlights: [
      '70-piece orchestra conducted by Maestro Mehta',
      'Neoclassical heritage facade lighting',
      'Intermission artisanal dessert bar',
    ],
    schedule: [
      { time: '19:00', title: 'Prelude & Seating', description: 'Horniman Circle doors open.' },
      { time: '19:30', title: 'Symphonic Programme', description: 'Two-part concert with intermission.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Tiered stone steps', price: 1800, totalQuantity: 220, availableQuantity: 170, soldQuantity: 50, perks: ['Concert seating'] },
      { name: 'Premium', description: 'Center parterre seats', price: 4800, totalQuantity: 80, availableQuantity: 52, soldQuantity: 28, perks: ['Center parterre', 'Intermission refreshments'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Formal Evening',
    isFeatured: false,
    isTrending: false,
    popularityScore: 810,
    tags: ['symphony', 'classical', 'concert', 'mumbai'],
  },
  {
    title: 'Bespoke Watchmaking & Horology Salon',
    subtitle: 'Independent Swiss & Indian Micro-Mechanical Exhibition',
    description:
      'An intimate collector’s preview featuring master watchmakers demonstrating hand-guilloché dials, tourbillon assembly, and rare vintage calibres.',
    category: 'Art & Culture',
    organizer: orgUsers[2]._id,
    organizerProfile: orgProfiles[2]._id,
    coverImage: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(15),
    time: '16:00',
    venue: {
      name: 'The Oberoi Private Drawing Room',
      address: 'Nariman Point',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.927,
      longitude: 72.8205,
    },
    highlights: [
      'Loupe inspection of 25 rare mechanical timepieces',
      'Live watchmaker bench demonstration',
      'Private collector appraisal desk',
    ],
    schedule: [
      { time: '16:00', title: 'Private Viewing', description: 'Explore exhibition vitrines.' },
      { time: '17:30', title: 'Horology Talk', description: 'Independent watchmaking renaissance.' },
    ],
    ticketTiers: [
      { name: 'Standard', description: 'Salon admission', price: 3500, totalQuantity: 60, availableQuantity: 42, soldQuantity: 18, perks: ['Exhibition access', 'Collector booklet'] },
      { name: 'VIP', description: 'Private bench session & dinner', price: 8000, totalQuantity: 16, availableQuantity: 9, soldQuantity: 7, perks: ['Bench demonstration', 'Private dinner'] },
    ],
    eventType: 'Private Club',
    dressCode: 'Tailored Jacket',
    isFeatured: false,
    isTrending: false,
    popularityScore: 790,
    tags: ['horology', 'watches', 'luxury', 'mumbai'],
  },
  {
    title: 'Architectural Heritage Walk & Tea',
    subtitle: 'Art Deco Gems of South Mumbai with Historian Dr. Sen',
    description:
      'Discover the story behind Mumbai’s UNESCO-listed Art Deco promenades, followed by an invitation-only high tea inside a restored 1930s sea-facing mansion.',
    category: 'Workshops',
    organizer: orgUsers[0]._id,
    organizerProfile: orgProfiles[0]._id,
    coverImage: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(11),
    time: '16:30',
    venue: {
      name: 'Eros Cinema Heritage Promenade',
      address: 'Marine Drive, Churchgate',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      latitude: 18.9324,
      longitude: 72.8273,
    },
    highlights: [
      'Guided 90-minute Art Deco architectural trail',
      'Private access to a restored 1937 residence',
      'Darjeeling first-flush high tea',
    ],
    schedule: [
      { time: '16:30', title: 'Promenade Walk', description: 'Curated historical commentary.' },
      { time: '18:00', title: 'Mansion High Tea', description: 'Tea & savouries on the balcony.' },
    ],
    ticketTiers: [
      { name: 'Standard', description: 'Walk & High Tea', price: 1800, totalQuantity: 30, availableQuantity: 18, soldQuantity: 12, perks: ['Guided tour', 'High tea'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Smart Daytime',
    isFeatured: false,
    isTrending: false,
    popularityScore: 740,
    tags: ['architecture', 'heritage', 'mumbai'],
  },
  {
    title: 'Autumn Golf Invitational',
    subtitle: '18-Hole Classic Scramble & Clubhouse Trophy Dinner',
    description:
      'Tee off across manicured emerald fairways at dawn, followed by an evening awards dinner inside the historic timber-beamed clubhouse.',
    category: 'Sports',
    organizer: orgUsers[2]._id,
    organizerProfile: orgProfiles[2]._id,
    coverImage: 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(30),
    time: '06:30',
    venue: {
      name: 'Bangalore Golf Club',
      address: 'Sankey Road, High Grounds',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      latitude: 12.9904,
      longitude: 77.5844,
    },
    highlights: [
      '18-hole championship scramble format',
      'Dedicated caddy & refreshments cart',
      'Evening black-tie trophy dinner',
    ],
    schedule: [
      { time: '06:30', title: 'Shotgun Start', description: 'Breakfast & tee-off.' },
      { time: '19:00', title: 'Trophy Dinner', description: 'Clubhouse gala evening.' },
    ],
    ticketTiers: [
      { name: 'Standard', description: 'Single player entry', price: 5500, totalQuantity: 72, availableQuantity: 48, soldQuantity: 24, perks: ['Green fees', 'Clubhouse dinner'] },
      { name: 'VIP', description: 'Foursome captain package', price: 18000, totalQuantity: 16, availableQuantity: 10, soldQuantity: 6, perks: ['Priority tee time', 'Private caddy', 'Gala table'] },
    ],
    eventType: 'Private Club',
    dressCode: 'Collared Golf Attire / Blazer for Dinner',
    isFeatured: false,
    isTrending: false,
    popularityScore: 800,
    tags: ['golf', 'sports', 'bengaluru'],
  },
  {
    title: 'Design & AI Executive Salon',
    subtitle: 'Human Craftsmanship in the Age of Generative Systems',
    description:
      'An intimate afternoon symposium uniting principal product designers and AI researchers to examine taste, latency, and enduring digital craftsmanship.',
    category: 'Technology',
    organizer: orgUsers[1]._id,
    organizerProfile: orgProfiles[1]._id,
    coverImage: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(19),
    time: '14:00',
    venue: {
      name: 'T-Hub Heritage Wing',
      address: 'Knowledge City, Raidurg',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      latitude: 17.4342,
      longitude: 78.3792,
    },
    highlights: [
      'Curated talks from principal design leaders',
      'Interactive product critique tables',
      'Sunset terrace cocktails',
    ],
    schedule: [
      { time: '14:00', title: 'Opening Salon', description: 'Keynote & case studies.' },
      { time: '17:30', title: 'Terrace Reception', description: 'Networking over aperitifs.' },
    ],
    ticketTiers: [
      { name: 'General Admission', description: 'Symposium seat', price: 2100, totalQuantity: 140, availableQuantity: 98, soldQuantity: 42, perks: ['All talks', 'Terrace reception'] },
      { name: 'Premium', description: 'Roundtable workshop + front row', price: 4200, totalQuantity: 40, availableQuantity: 28, soldQuantity: 12, perks: ['Critique table', 'Front-row seating'] },
    ],
    eventType: 'In-Person',
    dressCode: 'Smart Modern',
    isFeatured: false,
    isTrending: false,
    popularityScore: 825,
    tags: ['design', 'ai', 'hyderabad', 'technology'],
  },
];

async function runSeed() {
  await connectDB();

  console.log('[Seed] Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    OrganizerProfile.deleteMany({}),
    Category.deleteMany({}),
    Event.deleteMany({}),
    Booking.deleteMany({}),
    Ticket.deleteMany({}),
    Wishlist.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  console.log('[Seed] Inserting categories...');
  await Category.insertMany(CATEGORIES);

  console.log('[Seed] Creating 10 regular users & 3 organizers...');
  const regularUsers = [];
  for (const u of REGULAR_USERS) {
    const created = await User.create({
      ...u,
      password: 'Password@123',
      role: 'user',
    });
    regularUsers.push(created);
  }

  const orgUsers = [];
  const orgProfiles = [];
  for (const org of ORGANIZERS) {
    const user = await User.create({
      name: org.name,
      email: org.email,
      phone: org.phone,
      password: 'Password@123',
      role: 'organizer',
      city: org.city,
      interests: ['Music', 'Networking', 'Art & Culture'],
    });
    const profile = await OrganizerProfile.create({
      user: user._id,
      organizationName: org.organizationName,
      tagline: org.tagline,
      bio: org.bio,
      city: org.city,
      verified: true,
      rating: 4.9,
      totalEvents: 5,
    });
    orgUsers.push(user);
    orgProfiles.push(profile);
  }

  console.log('[Seed] Creating 15 curated events...');
  const eventPayloads = buildEvents(orgUsers, orgProfiles);
  const events = [];
  for (const ev of eventPayloads) {
    const doc = await Event.create(ev);
    events.push(doc);
  }

  console.log('[Seed] Creating sample wishlist, bookings, tickets, and notifications...');
  const demoUser = regularUsers[0]; // aarav@eventsphere.in
  await Wishlist.insertMany([
    { user: demoUser._id, event: events[1]._id },
    { user: demoUser._id, event: events[4]._id },
    { user: demoUser._id, event: events[7]._id },
  ]);

  // Create a confirmed booking + QR ticket for Aarav on The Grand Jazz Evening
  const jazzEvent = events[0];
  const bookingCode = `ESP-${new Date().getFullYear()}-A1B2C3`;
  const demoBooking = await Booking.create({
    bookingCode,
    user: demoUser._id,
    event: jazzEvent._id,
    organizer: jazzEvent.organizer,
    items: [{ tierName: 'Premium', quantity: 2, unitPrice: 7500, subtotal: 15000 }],
    totalQuantity: 2,
    subtotal: 15000,
    platformFee: 375,
    taxAmount: 818,
    totalAmount: 16193,
    currency: 'INR',
    status: 'confirmed',
    paymentStatus: 'simulated',
    paymentMethod: 'dev_simulation',
    razorpayOrderId: 'sim_order_seed_001',
    razorpayPaymentId: 'sim_pay_seed_001',
    attendeeDetails: {
      name: demoUser.name,
      email: demoUser.email,
      phone: demoUser.phone,
    },
  });

  for (let i = 1; i <= 2; i += 1) {
    const ticketCode = `TKT-SEED00${i}`;
    const qrPayload = signTicketPayload(
      ticketCode,
      jazzEvent._id.toString(),
      demoBooking._id.toString()
    );
    const qrDataUrl = await generateQrDataUrl(qrPayload);
    await Ticket.create({
      ticketCode,
      booking: demoBooking._id,
      event: jazzEvent._id,
      user: demoUser._id,
      organizer: jazzEvent.organizer,
      tierName: 'Premium',
      holderName: demoUser.name,
      qrPayload,
      qrDataUrl,
      status: 'valid',
    });
  }

  // Create a second booking for another user so organizer dashboard has multiple attendees
  const secondUser = regularUsers[1];
  const galaEvent = events[2];
  const secondBooking = await Booking.create({
    bookingCode: `ESP-${new Date().getFullYear()}-D4E5F6`,
    user: secondUser._id,
    event: galaEvent._id,
    organizer: galaEvent.organizer,
    items: [{ tierName: 'VIP', quantity: 1, unitPrice: 14000, subtotal: 14000 }],
    totalQuantity: 1,
    subtotal: 14000,
    platformFee: 350,
    taxAmount: 763,
    totalAmount: 15113,
    currency: 'INR',
    status: 'confirmed',
    paymentStatus: 'simulated',
    paymentMethod: 'dev_simulation',
    razorpayOrderId: 'sim_order_seed_002',
    razorpayPaymentId: 'sim_pay_seed_002',
    attendeeDetails: {
      name: secondUser.name,
      email: secondUser.email,
      phone: secondUser.phone,
    },
  });

  const tkt2Code = 'TKT-SEED003';
  const qr2 = signTicketPayload(tkt2Code, galaEvent._id.toString(), secondBooking._id.toString());
  await Ticket.create({
    ticketCode: tkt2Code,
    booking: secondBooking._id,
    event: galaEvent._id,
    user: secondUser._id,
    organizer: galaEvent.organizer,
    tierName: 'VIP',
    holderName: secondUser.name,
    qrPayload: qr2,
    qrDataUrl: await generateQrDataUrl(qr2),
    status: 'valid',
  });

  await Notification.insertMany([
    {
      user: demoUser._id,
      title: 'Welcome to EventSphere',
      message: 'Your membership is active. Explore private salons, jazz evenings, and galas.',
      type: 'event_reminder',
      relatedEvent: jazzEvent._id,
    },
    {
      user: demoUser._id,
      title: 'Booking Confirmed',
      message: 'Your 2 Premium passes for The Grand Jazz Evening are ready with QR access.',
      type: 'booking_confirmed',
      relatedEvent: jazzEvent._id,
      relatedBooking: demoBooking._id,
    },
  ]);

  console.log('[Seed] Done! Summary:');
  console.log(`  Categories: ${CATEGORIES.length}`);
  console.log(`  Regular Users: ${regularUsers.length} (demo: aarav@eventsphere.in / Password@123)`);
  console.log(`  Organizers: ${orgUsers.length} (demo: organizer@eventsphere.in / Password@123)`);
  console.log(`  Events: ${events.length}`);

  process.exit(0);
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
