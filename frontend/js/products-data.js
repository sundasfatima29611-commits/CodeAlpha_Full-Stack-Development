// Trendora — original static product catalog (placeholder/dummy data).
// The real backend (trendora/backend) now serves products from MongoDB —
// backend/utils/seedProducts.js requires this exact file (via the CommonJS
// export at the bottom) to seed the database, so this array stays the single
// source of truth rather than being duplicated between frontend and backend.
// image = raw filename as it sits on disk in images/products/ (not URL-encoded —
// encode at render time so messy filenames with spaces stay easy to eyeball-verify).
//
// category/name accuracy: every entry below was checked against its actual photo
// (not guessed from filename or assigned by alternating index) — an earlier pass
// had 8 items mislabeled by gender and several colors misnamed; those are fixed here.

const TRENDORA_PRODUCTS = [
  // Women — explicit
  { id: 'co-ord-cream-set', name: 'Cream Co-ord Set', price: 58.00, category: 'women', image: 'Co ord girls.jpg', featured: true, description: 'A relaxed cream hoodie and matching wide-leg joggers, cut easy for everyday layering.' },
  { id: 'co-ord-olive-set', name: 'Olive Green Co-ord Set', price: 62.00, category: 'women', image: 'green co ord for girl.jpg', featured: false, description: 'An earthy olive set with a relaxed silhouette, built for transitional weather.' },
  { id: 'co-ord-nude-set', name: 'Nude Tone Co-ord Set', price: 55.00, category: 'women', image: 'skin co ords girl.jpg', featured: false, description: 'A monochrome nude set layering a button-down top over tailored trousers for a polished off-duty look.' },

  // Men — explicit
  { id: 'co-ord-charcoal-set-men', name: 'Charcoal Co-ord Set', price: 65.00, category: 'men', image: 'CO ORDS MAN.jpg', featured: true, description: 'A relaxed charcoal kurta and trouser set in a soft washed cotton.' },

  // Apparel
  { id: 'classic-white-tee', name: 'Classic White Tee', price: 24.00, category: 'women', image: 'white t-shirt .jpg', featured: false, description: 'An oversized crewneck tee in soft cotton — the wardrobe staple that goes with everything.' },

  // Accessories
  { id: 'everyday-cap', name: 'Everyday Cap', price: 18.00, category: 'accessories', image: 'cap product. 1.png', featured: true, description: 'An embroidered cotton dad cap with an adjustable strap-back closure.' },
  { id: 'hair-clip-set', name: 'Pearl & Satin Hair Clip Set', price: 22.00, category: 'accessories', image: 'accesories1.jpeg', featured: false, description: 'A five-piece set of satin scrunchies and pearl-embellished hair clips for finishing every look.' },
  { id: 'red-crossbody-bag', name: 'Red Leather Crossbody Bag', price: 65.00, category: 'accessories', image: 'accessories2.jpeg', featured: false, description: 'A structured red leather crossbody with a detachable wrist strap, sized for the essentials.' },
  { id: 'blue-stone-necklace', name: 'Blue Stone Statement Necklace', price: 34.00, category: 'accessories', image: 'acessories.jpeg', featured: false, description: 'An adjustable cord necklace strung with hand-painted stone pendants in shades of blue.' },
  { id: 'cosmetic-pouch-trio', name: 'Cosmetic Pouch Trio', price: 28.00, category: 'accessories', image: 'acessories3.jpeg', featured: false, description: 'Three pouches in fleece, leather, and floral-clasp finishes — perfect for makeup, chargers, or everyday clutter.' },
  { id: 'gold-knot-necklace', name: 'Gold Knot Pendant Necklace', price: 26.00, category: 'accessories', image: 'acessories5.jpeg', featured: false, description: 'A dainty gold-tone chain necklace with a sculpted knot pendant.' },
  { id: 'tortoiseshell-sunglasses', name: 'Tortoiseshell Sunglasses', price: 32.00, category: 'accessories', image: 'acessory2.jpeg', featured: false, description: 'Round tortoiseshell-acetate sunglasses with tinted amber lenses.' },
  { id: 'monogram-shoulder-bag', name: 'Monogram Shoulder Bag', price: 95.00, category: 'accessories', image: 'bag1.jpeg', featured: true, description: 'A monogram-canvas shoulder bag with gold-tone hardware and an adjustable chain strap.' },
  { id: 'woven-leather-tote', name: 'Woven Leather Tote', price: 88.00, category: 'accessories', image: 'bag2.jpeg', featured: false, description: 'A hand-woven leather tote in forest green, roomy enough for daily essentials.' },
  { id: 'buckle-shoulder-bag', name: 'Buckle Shoulder Bag', price: 72.00, category: 'accessories', image: 'bag4.jpeg', featured: false, description: 'A ruched leather shoulder bag finished with an oversized statement buckle.' },
  { id: 'cream-crescent-bag', name: 'Cream Crescent Shoulder Bag', price: 80.00, category: 'accessories', image: 'bag6.jpeg', featured: false, description: 'A crescent-shaped leather shoulder bag in cream with polished gold-tone hardware.' },
  { id: 'suede-hobo-bag', name: 'Suede Hobo Bag', price: 76.00, category: 'accessories', image: 'bag7.jpeg', featured: false, description: 'A slouchy suede hobo bag in rich brown, finished with a brass zip pull.' },

  // Co-ord sets — numbered. Every one of these depicts a woman (verified against
  // the actual photos); an earlier pass had wrongly alternated several of these
  // into "men" by index alone.
  { id: 'co-ord-white-embroidered-set', name: 'White Embroidered Co-ord Set', price: 48.00, category: 'women', image: 'coords 5.jpeg', featured: true, description: 'An open embroidered jacket over a matching floral-trim set, styled with heeled sandals.' },
  { id: 'co-ord-lilac-floral-set', name: 'Lilac Floral Co-ord Set', price: 62.00, category: 'women', image: 'coords 7.jpeg', featured: false, description: 'A lilac floral-print shirt and wide-leg trousers set with a soft, breezy drape.' },
  { id: 'co-ord-butter-yellow-set', name: 'Butter Yellow Co-ord Set', price: 56.00, category: 'women', image: 'coords 8.jpeg', featured: false, description: 'A buttery yellow floral-print jacket and matching trousers, styled with strappy heels.' },
  { id: 'co-ord-indigo-chevron-set', name: 'Indigo Chevron Co-ord Set', price: 70.00, category: 'women', image: 'coords 9.jpeg', featured: false, description: 'A chevron-print vest and wide-leg trousers set, styled with a matching cap and classic sneakers.' },
  { id: 'co-ord-cream-trim-set', name: 'Cream Trim Co-ord Set', price: 52.00, category: 'women', image: 'coords1.webp', featured: false, description: 'A relaxed cream pullover and matching trousers finished with contrast black trim.' },
  { id: 'co-ord-chocolate-set', name: 'Chocolate Co-ord Set', price: 66.00, category: 'women', image: 'coords2.jpeg', featured: false, description: 'A belted chocolate-brown jacket over matching wide-leg trousers, tied at the waist for definition.' },
  { id: 'co-ord-espresso-set', name: 'Espresso Co-ord Set', price: 45.00, category: 'women', image: 'coords3.webp', featured: false, description: 'An oversized draped top and matching wide-leg trousers in rich espresso tones.' },
  { id: 'co-ord-blue-stripe-set', name: 'Blue Stripe Co-ord Set', price: 74.00, category: 'women', image: 'coords4.webp', featured: false, description: 'A striped embroidered blouse and matching maxi skirt with scalloped floral trim.' },
  { id: 'co-ord-citrus-floral-set', name: 'Citrus Floral Co-ord Set', price: 60.00, category: 'women', image: 'coords6.jpeg', featured: false, description: 'A citrus-yellow floral tunic and matching trousers with contrast piping at the cuffs.' },
  { id: 'co-ord-teal-set', name: 'Teal Co-ord Set', price: 68.00, category: 'women', image: 'coords8.jpeg', featured: false, description: 'A teal tunic and matching trousers in a clean, minimal cut for effortless everyday wear.' },

  // Footwear — gender-neutral. Names verified against the actual photos (not
  // assumed from filenames — footw* turned out to be mostly flats/heels/boots,
  // not sneakers). footw9.jpeg is a promo collage with text baked in ("THE MANY
  // TEXTURES OF FOOTWEAR") — used only as the category-card banner, not listed
  // as an individual product.
  { id: 'footwear-espadrille-wedges', name: 'Espadrille Wedge Sandals', price: 62.00, category: 'footwear', image: 'footw 11.jpeg', featured: false, description: 'Woven espadrille wedges with crisscross ankle straps, wrapped in a jute platform sole.' },
  { id: 'footwear-slingback-heels', name: 'Slingback Heels', price: 58.00, category: 'footwear', image: 'footw1.webp', featured: true, description: 'Point-toe slingback heels in a subtly textured neutral fabric.' },
  { id: 'footwear-suede-moccasins', name: 'Suede Moccasins', price: 72.00, category: 'footwear', image: 'footw11.jpeg', featured: false, description: 'Classic suede moccasins with a contrast crepe sole, built for everyday wear.' },
  { id: 'footwear-woven-mary-janes', name: 'Woven Mary Jane Flats', price: 54.00, category: 'footwear', image: 'footw2.webp', featured: false, description: 'Woven mesh Mary Janes with an adjustable buckle strap.' },
  { id: 'footwear-corduroy-mary-janes-blue', name: 'Corduroy Mary Jane Flats', price: 50.00, category: 'footwear', image: 'footw3.webp', featured: false, description: 'Corduroy Mary Jane flats in a soft blue wash with a rounded toe.' },
  { id: 'footwear-corduroy-mary-janes-green', name: 'Emerald Mary Jane Flats', price: 50.00, category: 'footwear', image: 'footw4.webp', featured: false, description: 'Corduroy Mary Jane flats in a rich emerald with a buckled ankle strap.' },
  { id: 'footwear-floral-loafers', name: 'Floral Embroidered Loafers', price: 68.00, category: 'footwear', image: 'footw5.webp', featured: false, description: 'Knit loafers embroidered with a scattered floral motif, finished with a padded collar.' },
  { id: 'footwear-lace-mary-janes', name: 'Lace Mesh Mary Janes', price: 64.00, category: 'footwear', image: 'footw6.jpeg', featured: true, description: 'Sheer floral-lace Mary Janes with a delicate ankle strap.' },
  { id: 'footwear-leather-boots', name: 'Leather Lace-Up Boots', price: 85.00, category: 'footwear', image: 'footw7.jpeg', featured: false, description: 'Lace-up leather boots in a rich cognac tone with a durable lug sole.' },
  { id: 'footwear-hiking-boots', name: 'Trail Hiking Boots', price: 90.00, category: 'footwear', image: 'footw8.jpeg', featured: false, description: 'Waterproof hiking boots built for the trail, with reinforced lacing and a rugged sole.' },

  // Hoodies — gender + color verified against the actual photos.
  { id: 'hoodie-olive-men', name: 'Olive Hoodie', price: 42.00, category: 'men', image: 'HOODIE1.png', featured: true, description: 'An oversized olive pullover hoodie in soft brushed fleece, matched with joggers.' },
  { id: 'hoodie-navy-men', name: 'Navy Hoodie', price: 38.00, category: 'men', image: 'hoodies2.jpeg', featured: false, description: 'A classic navy pullover hoodie with a kangaroo pocket and drawstring hood.' },
  { id: 'hoodie-heather-grey', name: 'Heather Grey Varsity Hoodie', price: 45.00, category: 'men', image: 'oodies3.jpeg', featured: false, description: 'A heather grey varsity-print hoodie in heavyweight fleece.' },
  { id: 'hoodie-espresso-brown', name: 'Espresso Brown Hoodie', price: 50.00, category: 'men', image: 'hoodies4.jpeg', featured: false, description: 'An oversized espresso-brown hoodie with contrast graphic embroidery.' },
  { id: 'hoodie-emerald', name: 'Emerald Hoodie', price: 36.00, category: 'women', image: 'hoodies5.jpeg', featured: false, description: 'A relaxed emerald pullover hoodie with a soft brushed interior.' },
  { id: 'hoodie-mauve', name: 'Mauve Hoodie', price: 48.00, category: 'women', image: 'hoodies6.jpeg', featured: false, description: 'An oversized mauve hoodie in heavyweight fleece, matched with joggers.' },
  { id: 'hoodie-burgundy', name: 'Burgundy Hoodie', price: 40.00, category: 'women', image: 'hoodies7.jpeg', featured: false, description: 'A relaxed burgundy pullover hoodie with a kangaroo pocket.' },

  // New Arrivals hero sets — the 5 co-ord looks featured on the homepage banner.
  { id: 'new-arrivals-gold', name: 'Gold Fleece Co-ord Set', price: 128.00, category: 'women', image: 'hero-set-gold.png', featured: true, description: 'The New Arrivals hero set in warm gold fleece — an oversized hoodie and matching wide-leg joggers in a heavyweight brushed cotton blend.' },
  { id: 'new-arrivals-sky', name: 'Sky Fleece Co-ord Set', price: 132.00, category: 'women', image: 'hero-set-sky.png', featured: true, description: 'A powder-blue hoodie and jogger set in the same plush fleece as the hero set, finished with a relaxed, oversized fit.' },
  { id: 'new-arrivals-meadow', name: 'Meadow Fleece Co-ord Set', price: 118.00, category: 'women', image: 'hero-set-meadow.png', featured: false, description: 'A sage-green hoodie and jogger set in soft brushed fleece, cut generously for easy layering.' },
  { id: 'new-arrivals-rose', name: 'Rose Fleece Co-ord Set', price: 148.00, category: 'women', image: 'hero-set-rose.png', featured: true, description: 'The signature Rose set from the New Arrivals banner — a pink oversized hoodie and matching joggers in premium brushed fleece.' },
  { id: 'new-arrivals-lemon', name: 'Lemon Fleece Co-ord Set', price: 138.00, category: 'women', image: 'hero-set-lemon.png', featured: false, description: 'A soft lemon-yellow hoodie and jogger set in heavyweight fleece, rounding out the New Arrivals colorway lineup.' },
];

// Node/CommonJS export (backend/utils/seedProducts.js) — no-ops in the browser,
// where this file is loaded as a plain <script> and TRENDORA_PRODUCTS is global.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TRENDORA_PRODUCTS;
}
