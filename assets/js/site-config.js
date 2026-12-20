/*!
 * SITE CONFIGURATION — central defaults for every page.
 * Per-customer values come from data/customers.xlsx (one row per customer) and
 * override these defaults when the site is opened with ?c=<customer-slug>.
 * Published dashboard edits are stored in data/sites/<slug>.json.
 */
window.SITE_CONFIG = Object.freeze({
  defaultTenant: "aaranya-demo",          // shown when no ?c= is given
  customersWorkbook: "data/customers.xlsx", // Excel file with one row per customer
  customersSheet: "Customers",
  // Hosts allowed to render the site. Copies served from any other host are blanked out.
  // Add your GitHub Pages host (e.g. "yourname.github.io") and any custom domain.
  allowedHosts: ["localhost", "127.0.0.1", "*.github.io"],
  allowFileProtocol: true,               // set false before sharing demos, so saved copies do not open
  publishEndpoint: "",                   // Cloudflare Worker URL (see worker/README.md); empty = export mode
  // Optional free form service (e.g. "https://formspree.io/f/xxxx"). Empty = WhatsApp only.
  formEndpoint: "",
  business: {
    name: "Aaranya Interiors",
    tagline: "Interiors shaped around how you live",
    owner: "[Founder / Lead Designer Name]",
    phone: "+91 90000 00000",
    whatsapp: "919000000000",
    email: "hello@example.com",
    address: "[Your street address], Chennai, Tamil Nadu 600001",
    city: "Chennai",
    state: "Tamil Nadu",
    areas: "Anna Nagar, Velachery, Adyar, T. Nagar, OMR, Porur, Tambaram, ECR",
    hours: "Mon–Sat, 9:30 AM – 7:30 PM",
    maps_url: "https://www.google.com/maps/search/?api=1&query=Chennai+Tamil+Nadu",
    maps_query: "Chennai, Tamil Nadu",
    facebook: "https://www.facebook.com/",
    instagram: "https://www.instagram.com/",
    youtube: "https://www.youtube.com/",
    pinterest: "https://www.pinterest.com/",
    linkedin: "https://www.linkedin.com/",
    showreel_youtube_id: "3vsHNdE2LH0",
    hero_video_desktop: "",
    hero_video_mobile: ""
  },
  theme: {
    primary: "#c8642a", accent: "#b08d57", ink: "#1e1b18", bg: "#faf7f2", sand: "#f1ebe2", dark: "#1b1915",
    font_heading: "Playfair Display", font_body: "Poppins"
  },
  // Fonts offered in the dashboard (all free Google Fonts)
  fonts: ["Playfair Display","Cormorant Garamond","Fraunces","DM Serif Display","Libre Baskerville","Marcellus","Poppins","Inter","DM Sans","Manrope","Outfit","Jost","Mulish","Lato"],
  plan: { images: 200, videos: 30, storage_mb: 1024 },
  // Required media sizes (width x height) per device. Uploads are checked against these.
  mediaSizes: { d: [1600, 1000], t: [1024, 768], m: [720, 900] },
  videoSizes: { d: [1920, 1080], m: [1080, 1350] }
});
