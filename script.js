const ASSETS_DIR = "assets/";

/* Real photos from /assets. If one fails to load, the vector artwork below is used instead. */
function productPhoto(item, size, cls) {
  if (!item.image) return getProductArtSVG(item.id, size);
  return `<img src="${item.image}" alt="${escapeAttr(item.name)}" class="${cls || "menu-thumb"}" decoding="async" onerror="productPhotoFallback(this,'${item.id}',${size})" />`;
}

function productPhotoFallback(img, id, size) {
  img.onerror = null;
  img.outerHTML = getProductArtSVG(id, size);
}

function heroPhotoFallback(img) {
  img.onerror = null;
  img.outerHTML = getHeroArtSVG();
}

/* Bespoke Vector Emblem matching Safari Garage (Gear + Antlers + Mountain + Classic Coupe) */
function getBrandEmblemSVG(size = 180) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Safari Garage Emblem">
      <!-- Antlers & Mountain Peak -->
      <path d="M68 62C56 52 52 38 57 24M57 38C49 36 45 30 46 22M61 48C51 47 46 43 44 37" stroke="#3B1A16" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M132 62C144 52 148 38 143 24M143 38C151 36 155 30 154 22M139 48C149 47 154 43 156 37" stroke="#3B1A16" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M76 62L100 38L124 62" stroke="#3B1A16" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M93 46L100 52L107 46" stroke="#3B1A16" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Outer Gear Ring -->
      <circle cx="100" cy="112" r="56" stroke="#3B1A16" stroke-width="11" stroke-dasharray="14 11"/>
      <circle cx="100" cy="112" r="50" fill="#FFFDF9" stroke="#3B1A16" stroke-width="5"/>
      <circle cx="100" cy="112" r="42" stroke="#8C6D32" stroke-width="3.5"/>
      <!-- Tire Tread Arch -->
      <path d="M66 105A35 35 0 0 1 134 105" stroke="#3B1A16" stroke-width="7" stroke-dasharray="5 4"/>
      <!-- Classic Muscle Coupe Silhouette -->
      <path d="M58 117L68 106L84 99H114L129 107L141 114V124H58V117Z" fill="#3B1A16"/>
      <path d="M74 106L86 101H112L123 106H74Z" fill="#FFFDF9"/>
      <rect x="64" y="116" width="12" height="5" rx="2" fill="#FFFDF9"/>
      <rect x="124" y="116" width="12" height="5" rx="2" fill="#FFFDF9"/>
      <rect x="82" y="117" width="36" height="3.5" rx="1.5" fill="#D78536"/>
      <!-- Leaf & Road Swirl -->
      <path d="M72 132C86 138 114 138 134 123C124 138 98 146 74 139Z" fill="#3B1A16"/>
      <path d="M118 119C126 111 136 109 142 111C140 120 132 126 121 125Z" fill="#8C6D32"/>
    </svg>
  `;
}

/* Bespoke Vector Product Illustrations */
function getProductArtSVG(id, size = 86) {
  const arts = {
    "americano": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#EFE4D2"/>
        <ellipse cx="60" cy="96" rx="34" ry="8" fill="#D5C4AC"/>
        <path d="M36 42H84L78 88C77 93 72 96 66 96H54C48 96 43 93 42 88L36 42Z" fill="#FFFDF9" stroke="#2C1810" stroke-width="3"/>
        <path d="M83 50H91C96 50 99 54 99 59C99 65 94 70 88 70H81" fill="none" stroke="#2C1810" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="60" cy="43" rx="23" ry="6" fill="#2C1810"/>
        <ellipse cx="60" cy="43" rx="18" ry="4" fill="#6F3E23"/>
        <path d="M50 28C48 22 53 18 51 12M62 26C60 20 65 16 63 10M72 29C70 23 75 19 73 14" stroke="#925D48" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>
      </svg>`,
    "caffe-latte": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F2E5D3"/>
        <ellipse cx="60" cy="96" rx="36" ry="8" fill="#D6C3A8"/>
        <path d="M33 44H87L80 87C78 92 73 95 67 95H53C47 95 42 92 40 87L33 44Z" fill="#925D48" stroke="#2C1810" stroke-width="3"/>
        <ellipse cx="60" cy="44" rx="26" ry="7" fill="#C98A55"/>
        <path d="M60 48C53 43 51 39 56 38C58 38 60 40 60 40C60 40 62 38 64 38C69 39 67 43 60 48Z" fill="#FFFDF9"/>
        <path d="M86 52H94C99 52 102 56 102 61C102 67 97 71 91 71H83" fill="none" stroke="#2C1810" stroke-width="3.5" stroke-linecap="round"/>
      </svg>`,
    "palm-sugar-latte": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F4E4CE"/>
        <rect x="40" y="28" width="40" height="72" rx="8" fill="#FFFDF9" stroke="#2C1810" stroke-width="3"/>
        <path d="M42 74H78V92C78 96 75 98 71 98H49C45 98 42 96 42 92V74Z" fill="#8C4319"/>
        <rect x="42" y="46" width="36" height="30" fill="#E8C79B"/>
        <path d="M42 36H78V48C68 53 52 43 42 49V36Z" fill="#5A2D18"/>
        <rect x="46" y="42" width="11" height="11" rx="2" fill="#FFFDF9" opacity="0.75"/>
        <rect x="61" y="45" width="11" height="11" rx="2" fill="#FFFDF9" opacity="0.75"/>
        <path d="M66 14L58 34" stroke="#D78536" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
    "cold-brew": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#EADCCF"/>
        <path d="M41 32H79L75 94C74 97 71 99 68 99H52C49 99 46 97 45 94L41 32Z" fill="#3B1D12" stroke="#2C1810" stroke-width="3"/>
        <path d="M43 44H77L74 93H46L43 44Z" fill="#592B19"/>
        <rect x="47" y="46" width="12" height="12" rx="2.5" fill="#FFFDF9" opacity="0.35"/>
        <rect x="61" y="52" width="11" height="11" rx="2.5" fill="#FFFDF9" opacity="0.3"/>
        <circle cx="66" cy="40" r="8" fill="#D78536"/>
      </svg>`,
    "mont-blanc": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#EFE3D3"/>
        <path d="M39 40H81L75 94C74 97 71 99 68 99H52C49 99 46 97 45 94L39 40Z" fill="#4A2516" stroke="#2C1810" stroke-width="3"/>
        <path d="M38 40C38 30 48 24 60 24C72 24 82 30 82 40C74 44 66 41 60 44C54 41 46 44 38 40Z" fill="#FFFDF9" stroke="#2C1810" stroke-width="2.5"/>
        <circle cx="60" cy="24" r="4" fill="#D78536"/>
      </svg>`,
    "iced-cappuccino": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F2E6D6"/>
        <path d="M40 36H80L75 94C74 97 71 99 68 99H52C49 99 46 97 45 94L40 36Z" fill="#C79463" stroke="#2C1810" stroke-width="3"/>
        <path d="M39 36C39 27 49 22 60 22C71 22 81 27 81 36H39Z" fill="#FFFDF9" stroke="#2C1810" stroke-width="2.5"/>
        <circle cx="54" cy="29" r="1.5" fill="#6F3E23"/>
        <circle cx="62" cy="28" r="1.5" fill="#6F3E23"/>
        <circle cx="66" cy="31" r="1.5" fill="#6F3E23"/>
      </svg>`,
    "beef-curry-croissant": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F4E7D3"/>
        <ellipse cx="60" cy="86" rx="40" ry="10" fill="#D9C7AE"/>
        <path d="M26 74C30 50 48 40 60 40C72 40 90 50 94 74C82 80 38 80 26 74Z" fill="#D78536" stroke="#2C1810" stroke-width="3"/>
        <path d="M43 44C47 56 47 68 44 77M60 40V78M77 44C73 56 73 68 76 77" stroke="#8C4A19" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M46 66C54 62 66 62 74 66" stroke="#FACC15" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
    "apple-pie": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F3E5D0"/>
        <ellipse cx="60" cy="88" rx="40" ry="9" fill="#D7C3A6"/>
        <path d="M28 74L38 48H82L92 74C80 82 40 82 28 74Z" fill="#C97627" stroke="#2C1810" stroke-width="3"/>
        <path d="M36 56L84 68M84 56L36 68" stroke="#F3D299" stroke-width="4.5" stroke-linecap="round"/>
      </svg>`,
    "croissant-butter": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F5E8D5"/>
        <ellipse cx="60" cy="86" rx="40" ry="9" fill="#D9C7AE"/>
        <path d="M24 72C26 52 44 40 60 40C76 40 94 52 96 72C84 78 36 78 24 72Z" fill="#E0943E" stroke="#2C1810" stroke-width="3"/>
        <path d="M42 44C46 56 46 66 43 75M60 40V76M78 44C74 56 74 66 77 75" stroke="#9A5318" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`,
    "cinnamon-rolls": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F1E2CE"/>
        <ellipse cx="60" cy="88" rx="38" ry="9" fill="#D4C0A5"/>
        <rect x="30" y="48" width="60" height="32" rx="14" fill="#C97A34" stroke="#2C1810" stroke-width="3"/>
        <path d="M60 64C60 60 65 59 66 63C68 68 60 72 54 68C47 63 50 53 60 52C71 51 77 61 72 71" fill="none" stroke="#FFFDF9" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
    "pain-au-chocolate": `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#F2E4D1"/>
        <ellipse cx="60" cy="88" rx="39" ry="9" fill="#D4C1A7"/>
        <rect x="28" y="46" width="64" height="34" rx="12" fill="#D78536" stroke="#2C1810" stroke-width="3"/>
        <circle cx="44" cy="69" r="5" fill="#3B1A12"/>
        <circle cx="76" cy="69" r="5" fill="#3B1A12"/>
        <path d="M46 46V80M74 46V80" stroke="#9A5318" stroke-width="2.2"/>
      </svg>`
  };
  return arts[id] || `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <rect width="120" height="120" fill="#EFE4D2"/>
        <ellipse cx="60" cy="92" rx="36" ry="8" fill="#D5C4AC"/>
        <circle cx="60" cy="58" r="30" fill="#FFFDF9" stroke="#2C1810" stroke-width="3"/>
        <circle cx="60" cy="58" r="19" fill="none" stroke="#D78536" stroke-width="3" stroke-dasharray="4 5"/>
      </svg>`;
}

/* Hero Banner Atmospheric Roastery Illustration */
function getHeroArtSVG() {
  return `
    <svg class="hero-bg-art" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="roastGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3E2316"/>
          <stop offset="55%" stop-color="#26140D"/>
          <stop offset="100%" stop-color="#170C08"/>
        </linearGradient>
        <radialGradient id="warmLamp" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stop-color="#D78536" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#D78536" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="400" height="260" fill="url(#roastGrad)"/>
      <rect width="400" height="260" fill="url(#warmLamp)"/>
      <!-- Subtle Industrial Garage Arches & Coffee Beans -->
      <circle cx="62" cy="54" r="26" fill="#4E2D1E" opacity="0.45"/>
      <path d="M44 46C56 54 68 54 80 46" stroke="#26140D" stroke-width="3" fill="none"/>
      <circle cx="342" cy="184" r="34" fill="#4E2D1E" opacity="0.4"/>
      <path d="M318 176C334 188 350 188 366 176" stroke="#26140D" stroke-width="3.5" fill="none"/>
      <path d="M-20 220Q200 165 420 220" stroke="#D78536" stroke-opacity="0.16" stroke-width="2" fill="none"/>
    </svg>
  `;
}

/* Crisp Vector QRIS Illustration */
function getQrisSVG() {
  return `
    <svg width="150" height="150" viewBox="0 0 150 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="150" height="150" rx="8" fill="#FFFDF9"/>
      <!-- Finder Patterns -->
      <rect x="12" y="12" width="34" height="34" rx="4" fill="none" stroke="#2C1810" stroke-width="5"/>
      <rect x="21" y="21" width="16" height="16" rx="2" fill="#2C1810"/>
      <rect x="104" y="12" width="34" height="34" rx="4" fill="none" stroke="#2C1810" stroke-width="5"/>
      <rect x="113" y="21" width="16" height="16" rx="2" fill="#2C1810"/>
      <rect x="12" y="104" width="34" height="34" rx="4" fill="none" stroke="#2C1810" stroke-width="5"/>
      <rect x="21" y="113" width="16" height="16" rx="2" fill="#2C1810"/>
      <!-- Data Modules -->
      <g fill="#2C1810">
        <rect x="56" y="14" width="8" height="8"/><rect x="72" y="14" width="8" height="16"/><rect x="88" y="22" width="8" height="8"/>
        <rect x="56" y="30" width="16" height="8"/><rect x="80" y="38" width="16" height="8"/>
        <rect x="14" y="56" width="8" height="16"/><rect x="30" y="64" width="16" height="8"/><rect x="14" y="80" width="16" height="8"/>
        <rect x="38" y="88" width="8" height="8"/><rect x="56" y="88" width="16" height="8"/><rect x="88" y="88" width="8" height="16"/>
        <rect x="104" y="56" width="16" height="8"/><rect x="128" y="64" width="10" height="16"/><rect x="104" y="80" width="16" height="8"/>
        <rect x="56" y="106" width="8" height="16"/><rect x="72" y="114" width="16" height="8"/><rect x="56" y="130" width="24" height="8"/>
        <rect x="96" y="106" width="16" height="16"/><rect x="120" y="114" width="18" height="8"/><rect x="104" y="130" width="26" height="8"/>
      </g>
      <!-- Center Brand Badge -->
      <rect x="56" y="56" width="38" height="24" rx="5" fill="#2C1810"/>
      <text x="75" y="72" text-anchor="middle" fill="#D78536" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="11">QRIS</text>
    </svg>
  `;
}

const MENU_DATA = {
  Coffee: [
    {
      id: "americano",
      name: "Americano",
      badgeType: "classic",
      subLabel: "SIGNATURE ESPRESSO",
      price: 21000,
      strikePrice: 25000,
      rating: "4,8",
      kcal: "15 kcal",
      tag: "Classic · Low Cal",
      shortDesc: "Espresso blended with fresh water, creating a smooth yet bold coffee with a clean finish…",
      fullDesc: "Espresso blended with fresh water, creating a smooth yet bold coffee with a clean finish. Simple, timeless, and always a classic.",
      isCoffee: true
    },
    {
      id: "caffe-latte",
      name: "Caffé Latte",
      badgeType: "classic",
      subLabel: "ESPRESSO & MILK",
      price: 24000,
      strikePrice: 28000,
      rating: "4,9",
      kcal: "140 kcal",
      tag: "Customer Favorite",
      shortDesc: "A smooth combination of rich espresso and velvety steamed milk, creating a perfectly balanced taste with a creamy texture…",
      fullDesc: "A smooth combination of rich espresso and velvety steamed milk, creating a perfectly balanced taste with a creamy texture and delicate finish.",
      isCoffee: true
    },
    {
      id: "palm-sugar-latte",
      name: "Palm Sugar Latte",
      badgeType: "signature",
      subLabel: "GULA AREN BLEND",
      price: 25000,
      strikePrice: 29000,
      rating: "4,9",
      kcal: "185 kcal",
      tag: "Best Seller",
      shortDesc: "Rich espresso meets creamy milk and the natural sweetness of palm sugar, creating a smooth and delightful coffee",
      fullDesc: "Rich espresso meets creamy milk and the natural sweetness of palm sugar, creating a smooth and delightful coffee with warm caramel notes.",
      isCoffee: true
    },
    {
      id: "cold-brew",
      name: "Cold Brew",
      badgeType: "classic",
      subLabel: "18H SLOW STEEP",
      price: 23000,
      strikePrice: 27000,
      rating: "4,7",
      kcal: "10 kcal",
      tag: "Must Try",
      shortDesc: "Slow-brewed for a smoother taste, with rich coffee notes, gentle acidity, and a refreshing character in every sip.",
      fullDesc: "Slow-brewed for a smoother taste, with rich coffee notes, gentle acidity, and a refreshing character in every sip.",
      isCoffee: true
    },
    {
      id: "mont-blanc",
      name: "Mont Blanc",
      badgeType: "signature",
      subLabel: "CREAM TOPPED",
      price: 27000,
      strikePrice: 31000,
      rating: "4,9",
      kcal: "210 kcal",
      tag: "Signature",
      shortDesc: "Rich espresso meets creamy milk, finished with a luscious layer of smooth cream for a perfectly balanced indulgence.",
      fullDesc: "Rich espresso meets creamy milk, finished with a luscious layer of smooth cream for a perfectly balanced indulgence.",
      isCoffee: true
    },
    {
      id: "iced-cappuccino",
      name: "Iced Cappuccino",
      badgeType: "classic",
      subLabel: "CHILLED FOAM",
      price: 22000,
      strikePrice: 26000,
      rating: "4,8",
      kcal: "120 kcal",
      tag: "Most Popular",
      shortDesc: "Rich espresso meets chilled milk and velvety foam, creating a refreshing twist on a timeless coffee classic.",
      fullDesc: "Rich espresso meets chilled milk and velvety foam, creating a refreshing twist on a timeless coffee classic.",
      isCoffee: true
    }
  ],
  Bakery: [
    {
      id: "beef-curry-croissant",
      name: "Beef Curry Croissant",
      badgeType: "savory",
      subLabel: "SAVORY BAKEHOUSE",
      price: 21000,
      strikePrice: 25000,
      rating: "4,8",
      kcal: "290 kcal",
      tag: "Savory · Warm",
      shortDesc: "A golden, flaky croissant filled with savory beef curry and melted cheese. Bringing together rich spices, tender beef, and creamy…",
      fullDesc: "A golden, flaky croissant filled with savory beef curry and melted cheese. Bringing together rich spices, tender beef, and creamy melted cheese.",
      isCoffee: false
    },
    {
      id: "apple-pie",
      name: "Apple Pie",
      badgeType: "bakehouse",
      subLabel: "SPICED APPLE",
      price: 24000,
      strikePrice: 28000,
      rating: "4,8",
      kcal: "260 kcal",
      tag: "Customer Favorite",
      shortDesc: "A golden, buttery pastry filled with tender apples and a hint of warm cinnamon. Perfectly baked to create a delightful balance…",
      fullDesc: "A golden, buttery pastry filled with tender apples and a hint of warm cinnamon. Perfectly baked to create a delightful balance of sweet and tart.",
      isCoffee: false
    },
    {
      id: "croissant-butter",
      name: "Croissant Butter",
      badgeType: "classic",
      subLabel: "FRENCH LAMINATED",
      price: 25000,
      strikePrice: 29000,
      rating: "4,9",
      kcal: "240 kcal",
      tag: "Best Seller",
      shortDesc: "A classic French pastry made with layers of buttery dough, baked to golden perfection. Crispy on the outside, light and…",
      fullDesc: "A classic French pastry made with layers of buttery dough, baked to golden perfection. Crispy on the outside, light and airy inside.",
      isCoffee: false
    },
    {
      id: "cinnamon-rolls",
      name: "Cinnamon Rolls",
      badgeType: "sweet",
      subLabel: "GLAZED ROLL",
      price: 23000,
      strikePrice: 27000,
      rating: "4,8",
      kcal: "275 kcal",
      tag: "Must Try",
      shortDesc: "A soft and fluffy rolled pastry filled with aromatic cinnamon sugar, baked to golden perfection and finished with a smooth glaze…",
      fullDesc: "A soft and fluffy rolled pastry filled with aromatic cinnamon sugar, baked to golden perfection and finished with a smooth, sweet glaze.",
      isCoffee: false
    },
    {
      id: "pain-au-chocolate",
      name: "Pain Au Chocolate",
      badgeType: "signature",
      subLabel: "DARK CHOCOLATE",
      price: 27000,
      strikePrice: 31000,
      rating: "4,9",
      kcal: "310 kcal",
      tag: "Signature",
      shortDesc: "A classic French pastry made with delicate, buttery layers and filled with rich, melted chocolate. Golden and flaky on the…",
      fullDesc: "A classic French pastry made with delicate, buttery layers and filled with rich, melted chocolate. Golden and flaky on the outside.",
      isCoffee: false
    }
  ]
};

const TOPPINGS = [
  { id: "shot", label: "Extra Espresso Shot", price: 6000 },
  { id: "oat", label: "Switch To Oat Milk", price: 8000 },
  { id: "caramel", label: "Brown Sugar Caramel Drizzle", price: 5000 }
];

const TEMPS = ["Hot", "Warm", "Iced"];

/* each product id matches its photo: assets/<id>.png */
Object.values(MENU_DATA).forEach((list) => list.forEach((item) => { item.image = `${ASSETS_DIR}${item.id}.png`; }));

const state = {
  mode: "customer",
  screen: "splash",
  guestName: "",
  tableNumber: "",
  activeCategory: "Coffee",
  activeTagFilter: "All",
  selectedItem: null,
  custom: {
    tempIndex: 0,
    size: "Regular",
    beans: "House Blend (Nutty)",
    sweetness: "No Sugar",
    toppings: [],
    notes: "",
    qty: 1
  },
  cart: [],
  paymentMethod: null,
  cashType: "exact",
  cashChangeAmount: "",
  pendingRemoveIndex: null,
  lastOrder: null,
  bumpCart: false
};

let splashTimers = [];
let toastTimer = null;
let lastScreen = null;
let savedHomeScroll = 0;
let orderSeq = 0;

function formatRp(amount) {
  return "Rp " + Number(amount || 0).toLocaleString("id-ID");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, "&#39;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}

function clearSplashTimers() {
  splashTimers.forEach((t) => clearTimeout(t));
  splashTimers = [];
}

/* Preload + decode an image, trying each candidate until one works.
   Resolves with the working src, or null. Never rejects. */
function loadFirstImage(candidates) {
  return candidates.reduce((chain, src) => chain.then((found) => {
    if (found) return found;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => resolve(src));
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }), Promise.resolve(null));
}

const splashAssets = { emblem: null, wordmark: null };

function startSplashSequence() {
  clearSplashTimers();
  state.screen = "splash";

  // Wait (max ~1.2s) for the logos to be decoded so nothing pops in mid-animation.
  const timeout = new Promise((r) => setTimeout(r, 1200));
  const assets = Promise.all([
    loadFirstImage([`${ASSETS_DIR}logo-emblem.png`, `${ASSETS_DIR}logo png.png`]),
    loadFirstImage([`${ASSETS_DIR}logo-text-dark.png`, `${ASSETS_DIR}logo-text.png`])
  ]).then(([emblem, wordmark]) => {
    splashAssets.emblem = emblem;
    splashAssets.wordmark = wordmark;
  });

  Promise.race([assets, timeout]).then(() => {
    if (state.screen !== "splash") return;
    render();

    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    splashTimers.push(setTimeout(finishSplash, reduced ? 700 : 2500));
  });
}

/* Fade the splash out, then show the registration screen. */
function finishSplash() {
  clearSplashTimers();
  if (state.screen !== "splash") return;
  const el = document.querySelector(".splash-screen");
  if (!el) {
    state.screen = "signup";
    render();
    return;
  }
  el.classList.add("is-leaving");
  splashTimers.push(setTimeout(() => {
    if (state.screen === "splash") {
      state.screen = "signup";
      render();
    }
  }, 380));
}

function jumpScreen(target) {
  clearSplashTimers();
  if (target === "splash") {
    startSplashSequence();
    return;
  }
  if (target === "cashier") {
    setMode("kasir");
    return;
  }
  state.mode = "customer";
  if (typeof adminState !== "undefined") adminState.unlocked = false;
  if (target === "checkout" && state.cart.length === 0) {
    state.cart.push({
      id: "palm-sugar-latte",
      name: "Palm Sugar Latte",
      unitPrice: 25000,
      qty: 1,
      specText: "iced - regular - less sugar - House Blend (Nutty)"
    });
  }
  if (!state.guestName) state.guestName = "Raka";
  if (!state.tableNumber) state.tableNumber = "04";
  state.screen = target;
  render();
}

function getCartCount() {
  return state.cart.reduce((sum, item) => sum + item.qty, 0);
}

function getCartSubtotal() {
  return state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
}

function getCurrentCustomUnitPrice() {
  if (!state.selectedItem) return 0;
  const sizeUpcharge = state.selectedItem.isCoffee && state.custom.size === "Large" ? 4000 : 0;
  const toppingsSum = state.custom.toppings.reduce((acc, tId) => {
    const found = TOPPINGS.find((t) => t.id === tId);
    return acc + (found ? found.price : 0);
  }, 0);
  return state.selectedItem.price + sizeUpcharge + toppingsSum;
}

function renderSplash() {
  const emblemSrc = splashAssets.emblem;
  const wordmarkSrc = splashAssets.wordmark;

  return `
    <div class="screen splash-screen" onclick="skipSplash()">
      <div class="splash-stage">
        <div class="splash-brand-row">
          <div class="splash-divider"></div>
          ${wordmarkSrc
            ? `<img src="${wordmarkSrc}" alt="Safari Garage" class="splash-wordmark-img" decoding="async" />`
            : `<div class="splash-wordmark-fallback">SAFARI<br/>GARAGE</div>`}
        </div>
        <div class="splash-emblem-wrap">
          <div class="splash-emblem-inner">
            ${emblemSrc
              ? `<img src="${emblemSrc}" alt="Safari Garage Emblem" class="splash-logo-img" decoding="async" />`
              : getBrandEmblemSVG(210)}
          </div>
        </div>
      </div>
      <div class="splash-skip-hint">Tap layar untuk lanjut</div>
    </div>
  `;
}

function renderSignUp() {
  return `
    <div class="screen signup-screen">
      <div class="signup-hero">
        <img
          src="${ASSETS_DIR}logo-text-light.png"
          alt="Safari Garage"
          class="signup-logo-img"
          onerror="this.style.display='none';this.nextElementSibling.style.display='block';"
        />
        <div class="signup-brand-fallback">SAFARI<br/>GARAGE</div>
        <div class="signup-subtitle">Dine-In Table Registration</div>
      </div>

      <div class="signup-card">
        <div class="signup-field-group">
          <label class="signup-label" for="guestNameInput">Name</label>
          <input
            id="guestNameInput"
            data-keep="name"
            autocomplete="given-name"
            enterkeyhint="next"
            onkeydown="if(event.key==='Enter'){document.getElementById('tableNumberInput').focus()}"
            class="signup-input"
            type="text"
            value="${escapeAttr(state.guestName)}"
            oninput="onNameInput(this.value)"
          />
        </div>

        <div class="signup-field-group">
          <label class="signup-label" for="tableNumberInput">Table Number</label>
          <input
            id="tableNumberInput"
            data-keep="table"
            inputmode="numeric"
            enterkeyhint="go"
            onkeydown="if(event.key==='Enter'){submitTableSignUp()}"
            class="signup-input"
            type="text"
            value="${escapeAttr(state.tableNumber)}"
            oninput="onTableInput(this.value)"
          />
        </div>

        <div id="signupError" class="signup-error" role="alert"></div>

        <button type="button" class="signup-btn" onclick="submitTableSignUp()">Confirm And Explore Menu</button>
      </div>
    </div>
  `;
}

function getFilteredMenuItems() {
  const items = MENU_DATA[state.activeCategory] || [];
  if (state.activeTagFilter === "All") return items;
  return items.filter((item) => item.tag.toLowerCase().includes(state.activeTagFilter.toLowerCase()));
}

function renderMenuCardsHTML(items) {
  if (!items.length) return `<div class="menu-empty">Belum ada menu di kategori ini.</div>`;
  return items.map((item, idx) => `
    <button
      type="button"
      class="menu-item-card ${isSoldOut(item.id) ? "is-soldout" : ""}"
      style="animation-delay:${idx * 38}ms;"
      onclick="${isSoldOut(item.id) ? `showToast('${escapeAttr(item.name)} sedang habis')` : `openById('${item.id}')`}"
    >
      <div class="menu-thumb-box">
        ${productPhoto(item, 86)}
      </div>
      <div class="menu-item-body">
        <div>
          <div class="menu-item-top">
            <span class="menu-item-name">${escapeHtml(item.name)}</span>
            <span class="menu-item-price">${formatRp(item.price)}</span>
          </div>
          <p class="menu-item-desc">${escapeHtml(item.shortDesc)}</p>
        </div>
        <div class="menu-item-bottom">
          ${item.tag ? `<span class="menu-tag-pill">${escapeHtml(item.tag)}</span>` : "<span></span>"}
          ${isSoldOut(item.id) ? '<span class="soldout-pill">Habis</span>' : '<span class="menu-detail-link">Customize &rsaquo;</span>'}
        </div>
      </div>
    </button>
  `).join("");
}

function renderHomeMenu() {
  const items = getFilteredMenuItems();
  const totalCount = getCartCount();
  const subtotal = getCartSubtotal();
  const guestLabel = state.guestName.trim() ? state.guestName.trim() : "Guest";
  const tableLabel = state.tableNumber.trim()
    ? (/^table/i.test(state.tableNumber.trim()) ? state.tableNumber.trim() : `Table ${state.tableNumber.trim().padStart(2, "0")}`)
    : "Table 04";

  const filterChips = ["All", "Best Seller", "Signature", "Favorite"];

  return `
    <div class="screen">
      <div class="menu-scroll-area">
        <div class="hero-banner">
          <img class="hero-bg-art" src="${ASSETS_DIR}hero-banner.png" alt="" decoding="async" onerror="heroPhotoFallback(this)" />
          <div class="hero-scrim">
            <div class="hero-top-guest-bar">
              <button type="button" class="guest-chip" onclick="editTableInfo()" title="Ubah nama/meja">
                <span>&#9786;</span>
                <span>Hi, ${escapeHtml(guestLabel)}</span>
              </button>
              <button type="button" class="guest-chip" onclick="editTableInfo()">
                <span>${escapeHtml(tableLabel)}</span>
              </button>
            </div>
            <div class="hero-est">EST. COFFEE &amp; BAKEHOUSE</div>
            <img
                  src="${ASSETS_DIR}logo-text-light.png"
                  alt="Safari Garage"
                  class="hero-wordmark-img"
                  onerror="this.style.display='none';this.nextElementSibling.style.display='block';"
                />
                <div class="hero-title" style="display:none;">SAFARI<br/>GARAGE</div>
            <div class="hero-status-pill">
              <span class="dot-green"></span>
              <span>Open Today</span>
              <span class="dot-sep"></span>
              <span>07.00 - 22.00</span>
            </div>
          </div>
        </div>

        <div class="menu-sheet">
          <div class="menu-header-row">
            <h1 class="menu-heading">OUR MENU</h1>
            <span class="menu-count-badge" id="menuCountBadge">${items.length} Items</span>
          </div>
          <p class="menu-subcaption">handcrafted coffee &amp; freshly baked pastries</p>

          <div class="category-switch" id="categorySwitch" data-active="${state.activeCategory}" role="tablist">
            <div class="category-glider"></div>
            <button
              type="button"
              class="category-btn ${state.activeCategory === "Coffee" ? "active" : ""}"
              onclick="selectCategory('Coffee')"
            >Coffee &amp; Drinks</button>
            <button
              type="button"
              class="category-btn ${state.activeCategory === "Bakery" ? "active" : ""}"
              onclick="selectCategory('Bakery')"
            >Artisan Bakery</button>
          </div>

          <div class="filter-pills-row" id="filterPillsRow">
            ${filterChips.map((chip) => `
              <button
                type="button"
                class="filter-chip ${state.activeTagFilter === chip ? "active" : ""}"
                onclick="selectTagFilter('${chip}')"
              >${chip}</button>
            `).join("")}
          </div>

          <div class="menu-list" id="menuList">
            ${renderMenuCardsHTML(items)}
          </div>
        </div>
      </div>

      <div class="fixed-bottom-bar ${totalCount ? "" : "is-empty"}" role="button" tabindex="0" onclick="goToCheckout()" onkeydown="if(event.key==='Enter')goToCheckout()">
        <div class="cart-bar-left">
          <div class="cart-count-box ${state.bumpCart ? "bump" : ""}">${totalCount}</div>
          <span class="cart-bar-label">${totalCount ? "Lihat pesanan Anda" : "Pilih menu terlebih dahulu"}</span>
        </div>
        <div class="cart-bar-right">
          <span>${formatRp(subtotal)}</span>
          <span class="cart-arrow">&rsaquo;</span>
        </div>
      </div>
    </div>
  `;
}

function renderProductDetail() {
  const item = state.selectedItem;
  if (!item) return renderHomeMenu();

  const unitTotal = getCurrentCustomUnitPrice() * state.custom.qty;
  const tempPercent = state.custom.tempIndex === 0 ? 15 : state.custom.tempIndex === 1 ? 52 : 100;

  return `
    <div class="screen">
      <div class="detail-scroll-area">
        <div class="detail-hero-wrap">
          <button type="button" class="back-pill-btn" onclick="backToMenu()">
            <span>&lsaquo;</span>
            <span>Back</span>
          </button>
          ${productPhoto(item, 240, "detail-hero-img")}
        </div>

        <div class="detail-sheet">
          <div class="detail-title-banner">
            <span class="detail-product-name">${escapeHtml(item.name)}</span>
            <span class="detail-type-badge">${escapeHtml(item.badgeType)}</span>
          </div>

          ${item.subLabel ? `<div class="detail-sub-label">${escapeHtml(item.subLabel)}</div>` : ""}

          <div class="detail-price-row">
            <div class="detail-price-left">
              <span class="detail-price-now">${formatRp(item.price)}</span>
              ${Number(item.strikePrice) > Number(item.price) ? `<span class="detail-price-strike">${Number(item.strikePrice).toLocaleString("id-ID")}</span>` : ""}
            </div>
            ${item.rating || item.kcal ? `<div class="detail-meta-pills">
              ${item.rating ? `<span class="detail-meta-pill">&#9733; <strong>${escapeHtml(item.rating)}</strong></span>` : ""}
              ${item.kcal ? `<span class="detail-meta-pill">${escapeHtml(item.kcal)}</span>` : ""}
            </div>` : ""}
          </div>

          <p class="detail-desc">${escapeHtml(item.fullDesc)}</p>
          <div class="detail-divider"></div>

          ${item.isCoffee ? `
            <div class="temp-box">
              <div class="section-heading-line">
                <span class="section-heading-title">SERVE TEMPERATURE</span>
                <span class="section-heading-hint">Slide or tap</span>
              </div>
              <div class="temp-labels" id="tempLabels">
                ${TEMPS.map((t, idx) => `
                  <button
                    type="button"
                    class="temp-label-btn ${state.custom.tempIndex === idx ? "active" : ""}"
                    data-temp-idx="${idx}"
                    onclick="setTemp(${idx})"
                  >${t}</button>
                `).join("")}
              </div>
              <div class="temp-track-wrap">
                <div class="temp-rail">
                  <div class="temp-fill" id="tempFill" style="width:${tempPercent}%;"></div>
                </div>
              </div>
              <input
                id="tempSlider"
                type="range"
                min="0"
                max="2"
                step="1"
                value="${state.custom.tempIndex}"
                class="temp-slider"
                oninput="setTemp(Number(this.value))"
                aria-label="Serve Temperature"
              />
            </div>

            <div class="option-block">
              <div class="section-heading-line">
                <span class="section-heading-title">CUP SIZE</span>
                <span class="section-heading-hint">Tap to select</span>
              </div>
              <div class="two-col-grid">
                <button
                  type="button"
                  class="choice-card ${state.custom.size === "Regular" ? "selected" : ""}"
                  data-size="Regular"
                  onclick="setSize('Regular')"
                >
                  <span class="choice-title">REGULAR</span>
                  <span class="choice-sub">12 oz (355 ml)</span>
                </button>
                <button
                  type="button"
                  class="choice-card ${state.custom.size === "Large" ? "selected" : ""}"
                  data-size="Large"
                  onclick="setSize('Large')"
                >
                  <span class="choice-title">LARGE (+Rp 4.000)</span>
                  <span class="choice-sub">16 oz (473 ml)</span>
                </button>
              </div>
            </div>

            <div class="option-block">
              <div class="section-heading-line">
                <span class="section-heading-title">COFFEE BEANS</span>
                <span class="section-heading-hint">Tap to select</span>
              </div>
              <div class="two-col-grid">
                <button
                  type="button"
                  class="choice-card ${state.custom.beans === "House Blend (Nutty)" ? "selected" : ""}"
                  data-beans="House Blend (Nutty)"
                  onclick="setBeans('House Blend (Nutty)')"
                >
                  <span class="choice-title">House Blend (Nutty)</span>
                </button>
                <button
                  type="button"
                  class="choice-card ${state.custom.beans === "Full Arabica (Fruity)" ? "selected" : ""}"
                  data-beans="Full Arabica (Fruity)"
                  onclick="setBeans('Full Arabica (Fruity)')"
                >
                  <span class="choice-title">Full Arabica (Fruity)</span>
                </button>
              </div>
            </div>

            <div class="option-block">
              <div class="section-heading-line">
                <span class="section-heading-title">SWEETNESS LEVEL</span>
                <span class="section-heading-hint">Tap to select</span>
              </div>
              <div class="three-col-grid">
                ${["No Sugar", "Less Sugar", "Normal"].map((lvl) => `
                  <button
                    type="button"
                    class="choice-card ${state.custom.sweetness === lvl ? "selected" : ""}"
                    data-sweet="${lvl}"
                    onclick="setSweetness('${lvl}')"
                  >
                    <span class="choice-title">${lvl}</span>
                  </button>
                `).join("")}
              </div>
            </div>

            <div class="option-block">
              <div class="section-heading-line">
                <span class="section-heading-title">EXTRA TOPPINGS</span>
                <span class="section-heading-hint">Optional</span>
              </div>
              <div class="toppings-list">
                ${TOPPINGS.map((top) => {
                  const checked = state.custom.toppings.includes(top.id);
                  return `
                    <button
                      type="button"
                      class="topping-row ${checked ? "checked" : ""}"
                      data-topping="${top.id}"
                      onclick="toggleTopping('${top.id}')"
                    >
                      <span class="topping-left">
                        <span class="topping-checkbox">${checked ? "&#10003;" : ""}</span>
                        <span class="topping-name">${top.label}</span>
                      </span>
                      <span class="topping-price">+ ${formatRp(top.price)}</span>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>
          ` : `
            <div class="option-block">
              <div class="section-heading-line">
                <span class="section-heading-title">SERVING STYLE</span>
                <span class="section-heading-hint">Tap to select</span>
              </div>
              <div class="two-col-grid">
                <button
                  type="button"
                  class="choice-card ${state.custom.tempIndex === 1 ? "selected" : ""}"
                  data-temp-idx="1"
                  onclick="setTemp(1)"
                >
                  <span class="choice-title">WARM SERVED</span>
                  <span class="choice-sub">Freshly warmed</span>
                </button>
                <button
                  type="button"
                  class="choice-card ${state.custom.tempIndex === 0 ? "selected" : ""}"
                  data-temp-idx="0"
                  onclick="setTemp(0)"
                >
                  <span class="choice-title">ROOM / CLASSIC</span>
                  <span class="choice-sub">Original texture</span>
                </button>
              </div>
            </div>
          `}

          <div class="option-block">
            <div class="section-heading-line">
              <span class="section-heading-title">NOTES FOR BARISTA</span>
              <span class="section-heading-hint">Max 140 chars</span>
            </div>
            <textarea
              data-keep="notes"
              maxlength="140"
              class="notes-textarea"
              placeholder="Tulis catatan khusus untuk barista di sini…"
              oninput="setNotes(this.value)"
            >${escapeHtml(state.custom.notes)}</textarea>
          </div>
        </div>
      </div>

      <div class="add-order-bar">
        <div class="qty-stepper">
          <button type="button" class="qty-btn" onclick="changeCustomQty(-1)" aria-label="Kurangi jumlah">&minus;</button>
          <span class="qty-val" id="detailQtyVal">${state.custom.qty}</span>
          <button type="button" class="qty-btn" onclick="changeCustomQty(1)" aria-label="Tambah jumlah">+</button>
        </div>
        <button type="button" class="add-order-cta" onclick="addCustomizedToCart()">
          <span class="add-order-text">Add to order</span>
          <span class="add-order-price-pill" id="detailTotalPill">${formatRp(unitTotal)}</span>
        </button>
      </div>
    </div>
  `;
}

function renderCheckout() {
  const totalCount = getCartCount();
  const subtotal = getCartSubtotal();
  const tax = 0;
  const totalTagihan = subtotal + tax;
  const rawTable = state.tableNumber.trim() || "04";
  const displayTable = /^table/i.test(rawTable) ? rawTable : `Table ${rawTable.padStart(2, "0")}`;

  const numericCash = Number(String(state.cashChangeAmount).replace(/\D/g, "")) || 0;
  const changeReturn = numericCash > totalTagihan ? numericCash - totalTagihan : 0;

  return `
    <div class="screen">
      <div class="fixed-top-header">
        <button type="button" class="back-pill-btn" style="position:static;" onclick="backToMenu()">
          <span>&lsaquo;</span>
          <span>Back</span>
        </button>
        <div class="checkout-header-center">
          <span class="checkout-brand-micro">SAFARI GARAGE</span>
          <h1 class="checkout-title">CHECK OUT</h1>
        </div>
        <span class="table-pill-badge">${escapeHtml(displayTable)}</span>
      </div>

      <div class="checkout-scroll-area">
        <div class="checkout-section-head">
          <h2 class="checkout-section-title">Order Summary</h2>
          <span class="checkout-meta-line">${totalCount} items &bull; dine in</span>
        </div>

        <div class="summary-card">
          ${state.cart.length === 0 ? `
            <div class="summary-empty">Keranjang masih kosong (0 item). Silakan pilih menu terlebih dahulu.</div>
          ` : `
            ${state.cart.map((entry, idx) => `
              <div class="summary-item-row">
                <div class="summary-item-left">
                  <button type="button" class="mini-adj-btn" onclick="changeCartQty(${idx}, -1)" aria-label="Kurangi ${escapeAttr(entry.name)}">&minus;</button>
                  <span class="qty-mini-badge">${entry.qty}x</span>
                  <button type="button" class="mini-adj-btn" onclick="changeCartQty(${idx}, 1)" aria-label="Tambah ${escapeAttr(entry.name)}">+</button>
                  <div style="margin-left:4px;min-width:0;">
                    <div class="summary-item-title">${escapeHtml(entry.name)}</div>
                    <div class="summary-item-spec">${escapeHtml(entry.specText)}</div>
                  </div>
                </div>
                <span class="summary-item-price">${formatRp(entry.unitPrice * entry.qty)}</span>
              </div>
            `).join("")}
          `}

          <div class="summary-hr"></div>
          <div class="summary-calc-row">
            <span>Subtotal</span>
            <span>${formatRp(subtotal)}</span>
          </div>
          <div class="summary-calc-row">
            <span>Value Added Tax</span>
            <span>${formatRp(tax)}</span>
          </div>
          <div class="summary-hr"></div>
          <div class="summary-total-row">
            <span>Total Tagihan</span>
            <span>${formatRp(totalTagihan)}</span>
          </div>
        </div>

        <h2 class="checkout-section-title">Payment Method</h2>
        <p class="checkout-subnote">Pilih metode pembayaran yang paling nyaman untuk Anda</p>

        <!-- QRIS Card -->
        <div class="payment-card ${state.paymentMethod === "QRIS" ? "selected" : ""}" onclick="selectPaymentMethod('QRIS')">
          <div class="payment-card-header">
            <div class="payment-card-left">
              <div class="payment-icon-box">&#9635;</div>
              <div>
                <div class="payment-title-line">
                  <span class="payment-title">QRIS</span>
                  <span class="payment-badge">Instant</span>
                </div>
                <div class="payment-sub">GoPay, OVO, Dana, ShopeePay, BCA, Mandiri</div>
              </div>
            </div>
            <span class="radio-circle ${state.paymentMethod === "QRIS" ? "checked" : ""}"></span>
          </div>

          ${state.paymentMethod === "QRIS" ? `
            <div class="qris-panel" onclick="event.stopPropagation()">
              <div class="qris-box">
                ${getQrisSVG()}
              </div>
              <p class="qris-caption">
                Scan kode QR di atas menggunakan aplikasi e-wallet atau mobile banking Anda senilai <strong>${formatRp(totalTagihan)}</strong>
              </p>
              <button type="button" class="download-qris-btn" onclick="downloadQris()">
                &#8681; Download QRIS
              </button>
            </div>
          ` : ""}
        </div>

        <!-- Cash Card -->
        <div class="payment-card ${state.paymentMethod === "Cash" ? "selected" : ""}" onclick="selectPaymentMethod('Cash')">
          <div class="payment-card-header">
            <div class="payment-card-left">
              <div class="payment-icon-box">&#128181;</div>
              <div>
                <div class="payment-title-line">
                  <span class="payment-title">Cash</span>
                  <span class="payment-badge">Pay to waiters</span>
                </div>
                <div class="payment-sub">Bayar tunai langsung di meja Anda</div>
              </div>
            </div>
            <span class="radio-circle ${state.paymentMethod === "Cash" ? "checked" : ""}"></span>
          </div>

          ${state.paymentMethod === "Cash" ? `
            <div class="cash-panel" onclick="event.stopPropagation()">
              <div class="cash-condition-heading">Pilih kondisi uang tunai Anda:</div>

              <div class="cash-option-box ${state.cashType === "exact" ? "active" : ""}" onclick="setCashType('exact')">
                <div class="cash-option-top">
                  <span class="radio-circle ${state.cashType === "exact" ? "checked" : ""}"></span>
                  <div>
                    <div class="cash-option-title">Uang Pas (Exact Amount)</div>
                    <div class="cash-option-desc">
                      Siapkan uang pas senilai <strong>${formatRp(totalTagihan)}</strong>. Waiters akan menuju ke meja Anda.
                    </div>
                  </div>
                </div>
              </div>

              <div class="cash-option-box ${state.cashType === "change" ? "active" : ""}" onclick="setCashType('change')">
                <div class="cash-option-top">
                  <span class="radio-circle ${state.cashType === "change" ? "checked" : ""}"></span>
                  <div>
                    <div class="cash-option-title">Uang Tidak Pas (Butuh Kembalian)</div>
                    <div class="cash-option-desc">
                      Pilih atau tulis nominal uang Anda agar waiters menyiapkan kembalian:
                    </div>
                  </div>
                </div>
                <div class="cash-quick-chips">
                  ${[50000, 100000].map((nom) => `
                    <button
                      type="button"
                      class="cash-chip ${numericCash === nom ? "active" : ""}"
                      onclick="pickCashNominal(${nom})"
                    >${formatRp(nom)}</button>
                  `).join("")}
                </div>
                <input
                  type="text"
                  class="cash-change-input"
                  data-keep="cash"
                  inputmode="numeric"
                  placeholder="Contoh: 100000"
                  value="${escapeAttr(state.cashChangeAmount)}"
                  onfocus="setCashType('change')"
                  oninput="setCashChangeAmount(this.value)"
                />
                <div class="cash-change-preview" id="cashChangePreview">
                  ${changeReturn > 0 ? `Estimasi kembalian: ${formatRp(changeReturn)}` : ""}
                </div>
              </div>
            </div>
          ` : ""}
        </div>
      </div>

      <div class="confirm-bottom-bar">
        <div class="total-payment-stack">
          <span class="total-payment-label">TOTAL PAYMENT</span>
          <span class="total-payment-val">${formatRp(totalTagihan)}</span>
        </div>
        <button type="button" class="confirm-order-btn" onclick="confirmOrder()">Confirm Order</button>
      </div>

      ${renderRemoveModal()}
    </div>
  `;
}

function renderRemoveModal() {
  if (state.pendingRemoveIndex === null) return "";
  const target = state.cart[state.pendingRemoveIndex];
  if (!target) return "";

  return `
    <div class="modal-backdrop" onclick="cancelRemoveItem()">
      <div class="remove-modal-card" onclick="event.stopPropagation()">
        <div class="remove-modal-title">Hapus item dari pesanan?</div>
        <div class="remove-modal-item">${target.qty}x ${escapeHtml(target.name)}</div>
        <div class="remove-modal-actions">
          <button type="button" class="modal-choice-btn" data-action="cancel-remove" onclick="cancelRemoveItem()">Batal</button>
          <div class="modal-v-divider"></div>
          <button type="button" class="modal-choice-btn danger" onclick="confirmRemoveItem()">Ya, hapus</button>
        </div>
      </div>
    </div>
  `;
}

function renderConfirmed() {
  const order = state.lastOrder || {
    orderNo: "#ID-001-01",
    table: "Table 04",
    totalPaid: 0,
    method: "QRIS"
  };

  return `
    <div class="screen">
      <div class="confirm-screen">
        <div class="confirm-brand-top">SAFARI<br/>GARAGE</div>
        <div class="badge-circle">
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#FFFDF9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <div class="confirm-thanks">Thank You So Much!</div>
        <p class="confirm-desc">Pesanan Anda sedang disiapkan oleh barista &amp; baker kami, dan akan segera diantar ke meja Anda.</p>

        <div class="receipt-card">
          <div class="receipt-row-top">
            <span>Order No : <strong>${escapeHtml(order.orderNo)}</strong></span>
            <span class="table-pill-badge">${escapeHtml(order.table)}</span>
          </div>
          <div class="receipt-row-paid">
            <span>Total Paid</span>
            <span>${formatRp(order.totalPaid)}</span>
          </div>
          <div class="receipt-method-box">
            <span class="receipt-method-left">Metode : ${escapeHtml(order.method)}</span>
            <span class="receipt-status-done">${receiptPayLabel(order)}</span>
          </div>
          ${renderReceiptStatus(order)}
          <div class="receipt-sign-1">Thank you for visiting Safari Garage</div>
          <div class="receipt-sign-2">hope you enjoy the coffee nicely and the place comfortably</div>
        </div>
      </div>

      <button type="button" class="back-menu-btn" onclick="backToMenuFromReceipt()">
        Back to Menupage
      </button>
    </div>
  `;
}

/* ================= INTERACTIVE HANDLERS (SMOOTH & IN-PLACE) ================= */
function skipSplash() {
  finishSplash();
}

function clearSignupError() {
  const e = document.getElementById("signupError");
  if (e) e.textContent = "";
}

function onNameInput(val) {
  state.guestName = val;
  clearSignupError();
}

function onTableInput(val) {
  state.tableNumber = val;
  clearSignupError();
}

function submitTableSignUp() {
  const errEl = document.getElementById("signupError");
  if (!state.guestName.trim() || !state.tableNumber.trim()) {
    if (errEl) errEl.textContent = "Harap isi Name dan Table Number terlebih dahulu.";
    return;
  }
  if (errEl) errEl.textContent = "";
  state.screen = "home";
  render();
}

function editTableInfo() {
  state.screen = "signup";
  render();
}

/* Smooth Category Switch using Sliding Glider without full-page re-render */
function selectCategory(cat) {
  if (state.activeCategory === cat) return;
  state.activeCategory = cat;
  state.activeTagFilter = "All";

  const sw = document.getElementById("categorySwitch");
  const list = document.getElementById("menuList");
  const badge = document.getElementById("menuCountBadge");
  const filterRow = document.getElementById("filterPillsRow");

  if (sw && list) {
    sw.setAttribute("data-active", cat);
    sw.querySelectorAll(".category-btn").forEach((btn, i) => {
      btn.classList.toggle("active", (i === 0 && cat === "Coffee") || (i === 1 && cat === "Bakery"));
    });
    if (filterRow) {
      filterRow.querySelectorAll(".filter-chip").forEach((c) => {
        c.classList.toggle("active", c.textContent === "All");
      });
    }
    const items = getFilteredMenuItems();
    list.innerHTML = renderMenuCardsHTML(items);
    if (badge) badge.textContent = `${items.length} Items`;
  } else {
    render();
  }
}

function selectTagFilter(tag) {
  state.activeTagFilter = tag;
  const list = document.getElementById("menuList");
  const badge = document.getElementById("menuCountBadge");
  const filterRow = document.getElementById("filterPillsRow");
  if (list && filterRow) {
    filterRow.querySelectorAll(".filter-chip").forEach((c) => {
      c.classList.toggle("active", c.textContent === tag);
    });
    const items = getFilteredMenuItems();
    list.innerHTML = renderMenuCardsHTML(items);
    if (badge) badge.textContent = `${items.length} Items`;
  } else {
    render();
  }
}

function openById(id) {
  const all = [...MENU_DATA.Coffee, ...MENU_DATA.Bakery];
  const found = all.find((x) => x.id === id);
  if (found) {
    state.selectedItem = found;
    state.custom = {
      tempIndex: 0,
      size: "Regular",
      beans: "House Blend (Nutty)",
      sweetness: "No Sugar",
      toppings: [],
      notes: "",
      qty: 1
    };
    state.screen = "detail";
    render();
  }
}

function backToMenu() {
  state.screen = "home";
  render();
}

/* In-place DOM sync on Product Detail so scroll never jumps */
function syncDetailUI() {
  const unitTotal = getCurrentCustomUnitPrice() * state.custom.qty;
  const qtyEl = document.getElementById("detailQtyVal");
  const totalEl = document.getElementById("detailTotalPill");
  if (qtyEl) qtyEl.textContent = state.custom.qty;
  if (totalEl) totalEl.textContent = formatRp(unitTotal);

  const tempPercent = state.custom.tempIndex === 0 ? 15 : state.custom.tempIndex === 1 ? 52 : 100;
  const fillEl = document.getElementById("tempFill");
  const sliderEl = document.getElementById("tempSlider");
  if (fillEl) fillEl.style.width = `${tempPercent}%`;
  if (sliderEl) sliderEl.value = state.custom.tempIndex;

  document.querySelectorAll("[data-temp-idx]").forEach((el) => {
    const idx = Number(el.getAttribute("data-temp-idx"));
    el.classList.toggle("active", idx === state.custom.tempIndex);
    if (el.classList.contains("choice-card")) {
      el.classList.toggle("selected", idx === state.custom.tempIndex);
    }
  });

  document.querySelectorAll("[data-size]").forEach((el) => {
    el.classList.toggle("selected", el.getAttribute("data-size") === state.custom.size);
  });

  document.querySelectorAll("[data-beans]").forEach((el) => {
    el.classList.toggle("selected", el.getAttribute("data-beans") === state.custom.beans);
  });

  document.querySelectorAll("[data-sweet]").forEach((el) => {
    el.classList.toggle("selected", el.getAttribute("data-sweet") === state.custom.sweetness);
  });

  document.querySelectorAll("[data-topping]").forEach((el) => {
    const tId = el.getAttribute("data-topping");
    const isChecked = state.custom.toppings.includes(tId);
    el.classList.toggle("checked", isChecked);
    const box = el.querySelector(".topping-checkbox");
    if (box) box.innerHTML = isChecked ? "&#10003;" : "";
  });
}

function setTemp(idx) {
  state.custom.tempIndex = idx;
  syncDetailUI();
}

function setSize(sz) {
  state.custom.size = sz;
  syncDetailUI();
}

function setBeans(b) {
  state.custom.beans = b;
  syncDetailUI();
}

function setSweetness(s) {
  state.custom.sweetness = s;
  syncDetailUI();
}

function toggleTopping(id) {
  const exists = state.custom.toppings.includes(id);
  if (exists) {
    state.custom.toppings = state.custom.toppings.filter((x) => x !== id);
  } else {
    state.custom.toppings.push(id);
  }
  syncDetailUI();
}

function setNotes(val) {
  state.custom.notes = val;
}

function changeCustomQty(delta) {
  const next = state.custom.qty + delta;
  if (next >= 1) {
    state.custom.qty = next;
    syncDetailUI();
  }
}

function addCustomizedToCart() {
  const item = state.selectedItem;
  if (!item) return;
  const unitPrice = getCurrentCustomUnitPrice();
  const tempName = TEMPS[state.custom.tempIndex] || "Hot";
  const parts = item.isCoffee
    ? [tempName.toLowerCase(), state.custom.size.toLowerCase(), state.custom.sweetness.toLowerCase(), state.custom.beans]
    : [state.custom.tempIndex === 1 ? "warm served" : "room / classic"];
  if (state.custom.toppings.length > 0) {
    parts.push("+" + state.custom.toppings.length + " topping");
  }
  if (state.custom.notes.trim()) {
    parts.push("note: " + state.custom.notes.trim());
  }

  const specText = parts.join(" · ");
  const same = state.cart.find((c) => c.id === item.id && c.specText === specText && c.unitPrice === unitPrice);
  if (same) same.qty += state.custom.qty;
  else state.cart.push({ id: item.id, name: item.name, unitPrice, qty: state.custom.qty, specText });

  state.bumpCart = true;
  state.screen = "home";
  render();
  state.bumpCart = false;
  showToast(`${state.custom.qty}x ${item.name} ditambahkan ke keranjang`);
}

function goToCheckout() {
  if (getCartCount() === 0) {
    showToast("Keranjang masih kosong. Pilih menu dulu.");
    return;
  }
  state.screen = "checkout";
  render();
}

function selectPaymentMethod(method) {
  state.paymentMethod = state.paymentMethod === method ? null : method;
  render();
}

function setCashType(type) {
  state.cashType = type;
  render();
}

function pickCashNominal(nom) {
  state.cashType = "change";
  state.cashChangeAmount = String(nom);
  render();
}

function setCashChangeAmount(val) {
  state.cashChangeAmount = val;
  const previewEl = document.getElementById("cashChangePreview");
  if (previewEl) {
    const totalTagihan = getCartSubtotal();
    const numericCash = Number(String(val).replace(/\D/g, "")) || 0;
    const changeReturn = numericCash > totalTagihan ? numericCash - totalTagihan : 0;
    previewEl.textContent = changeReturn > 0 ? `Estimasi kembalian: ${formatRp(changeReturn)}` : "";
  }
}

function downloadQris() {
  showToast("QRIS Safari Garage siap dipindai!");
}

function changeCartQty(idx, delta) {
  const e = state.cart[idx];
  if (!e) return;
  if (e.qty + delta < 1) {
    state.pendingRemoveIndex = idx;
    render();
    return;
  }
  e.qty += delta;
  render();
}

function cancelRemoveItem() {
  state.pendingRemoveIndex = null;
  render();
}

function confirmRemoveItem() {
  if (state.pendingRemoveIndex !== null) {
    state.cart.splice(state.pendingRemoveIndex, 1);
    state.pendingRemoveIndex = null;
    if (state.cart.length === 0) {
      state.screen = "home";
    }
    render();
  }
}

function confirmOrder() {
  if (getCartCount() === 0) {
    showToast("Tidak ada item di keranjang.");
    return;
  }
  if (!state.paymentMethod) {
    showToast("Pilih metode pembayaran (QRIS atau Cash) dulu.");
    return;
  }

  const rawTable = state.tableNumber.trim() || "04";
  const formattedTable = /^table/i.test(rawTable)
    ? rawTable
    : `Table ${rawTable.padStart(2, "0")}`;

  state.lastOrder = {
    id: "o" + Date.now() + Math.floor(Math.random() * 1000),
    orderNo: "#ID-" + String(++orderSeq).padStart(3, "0") + "-" + String(Date.now()).slice(-2),
    table: formattedTable,
    totalPaid: getCartSubtotal(),
    method: state.paymentMethod
  };
  submitOrderToCashier(state.lastOrder);

  state.cart = [];
  state.paymentMethod = null;
  state.screen = "confirmed";
  render();
}

function backToMenuFromReceipt() {
  state.screen = "home";
  render();
}

function updatePreviewDock() {
  document.querySelectorAll(".preview-dock button").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-nav") === state.screen);
  });
}

function render() {
  const app = document.getElementById("app");
  if (!app) return;

  const scroller = app.querySelector(".menu-scroll-area, .detail-scroll-area, .checkout-scroll-area, .cashier-scroll-area, .admin-scroll-area");
  const scrollTop = scroller ? scroller.scrollTop : 0;
  const ae = document.activeElement;
  const focusKey = ae && ae.dataset && ae.dataset.keep ? ae.dataset.keep : null;
  const caret = focusKey ? [ae.selectionStart, ae.selectionEnd] : null;

  let html = "";
  switch (state.screen) {
    case "splash":
      html = renderSplash();
      break;
    case "signup":
      html = renderSignUp();
      break;
    case "detail":
      html = renderProductDetail();
      break;
    case "checkout":
      html = renderCheckout();
      break;
    case "confirmed":
      html = renderConfirmed();
      break;
    case "cashier":
      html = renderCashier();
      break;
    case "admin":
      html = renderAdmin();
      break;
    case "home":
    default:
      html = renderHomeMenu();
      break;
  }

  const changed = lastScreen !== state.screen;
  if (changed && lastScreen === "home") savedHomeScroll = scrollTop;
  app.innerHTML = html;

  const root = app.firstElementChild;
  const newScroller = app.querySelector(".menu-scroll-area, .detail-scroll-area, .checkout-scroll-area, .cashier-scroll-area, .admin-scroll-area");
  if (newScroller) {
    if (!changed) newScroller.scrollTop = scrollTop;
    else if (state.screen === "home") newScroller.scrollTop = savedHomeScroll;
  }
  if (changed && root) root.classList.add("screen-enter");
  lastScreen = state.screen;
  updatePreviewDock();
  updateRoleUI();

  if (focusKey) {
    const el = app.querySelector(`[data-keep="${focusKey}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      if (caret && el.setSelectionRange) {
        try { el.setSelectionRange(caret[0], caret[1]); } catch (e) {}
      }
    }
  }
}

/* Edge-swipe right gesture to go back & Escape to close modal */
(function setupSmoothGestures() {
  const frame = document.getElementById("app");
  if (!frame) return;

  let startX = 0;
  let startY = 0;

  frame.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
  }, { passive: true });

  frame.addEventListener("touchend", (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = Math.abs(t.clientY - startY);
    if (startX < 40 && dx > 78 && dy < 55) {
      const backBtn = frame.querySelector(".back-pill-btn");
      if (backBtn) backBtn.click();
    }
  }, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.pendingRemoveIndex !== null) {
      cancelRemoveItem();
    }
  });
})();

document.addEventListener("DOMContentLoaded", () => {
  startSplashSequence();
});
