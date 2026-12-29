export interface GtaService {
  slug: string;
  name: string;
  shortName: string;
  category:
    | "Mechanical & Climate"
    | "Water & Structure"
    | "Envelope & Exterior"
    | "Interior & Power"
    | "Property & Maintenance";
  iconName: string;
  tagline: string;
  priceRangeCad: string;
  responseSla: string;
  licenseRequired: string;
  rebateNote?: string;
  subTasks: string[];
  checklist: string[];
}

export const GTA_SERVICES: GtaService[] = [
  {
    slug: "hvac",
    name: "HVAC & Heat Pumps",
    shortName: "HVAC",
    category: "Mechanical & Climate",
    iconName: "flame",
    tagline:
      "Furnace repair, cold-climate heat pumps, central AC & ductless splits",
    priceRangeCad: "$140 – $12,500+ CAD",
    responseSla: "Under 30 mins for emergencies",
    licenseRequired: "TSSA Certified & HRAI Member",
    rebateNote:
      "Eligible heat pump & hybrid systems may qualify for Ontario / utility rebates.",
    subTasks: [
      "Furnace repair or no-heat emergency",
      "New high-efficiency furnace installation",
      "Cold-climate air-source heat pump",
      "Central AC repair or replacement",
      "Ductless mini-split system",
      "Annual tune-up & duct cleaning",
    ],
    checklist: [
      "TSSA contractor registration verified",
      "Manual J / heat-loss calculation on replacements",
      "Upfront written quote in CAD",
      "Parts & labour warranty terms documented",
    ],
  },
  {
    slug: "plumbing",
    name: "Plumbing & Drains",
    shortName: "Plumbing",
    category: "Water & Structure",
    iconName: "water",
    tagline:
      "Emergency leaks, drain snaking, sump pumps, backwater valves & water heaters",
    priceRangeCad: "$175 – $5,800+ CAD",
    responseSla: "15–45 mins for active leaks",
    licenseRequired: "Ontario Licensed Plumber (306A) & WSIB",
    rebateNote:
      "Toronto, Halton & Peel offer basement flooding subsidies for eligible homes.",
    subTasks: [
      "Active leak or burst pipe emergency",
      "Main drain clog / camera inspection",
      "Backwater valve & sump pump install",
      "Tankless or hot water tank replacement",
      "Lead water line / Kitec pipe replacement",
      "Fixture, rough-in & bathroom plumbing",
    ],
    checklist: [
      "306A Ontario Trade Certificate & Master Plumber oversight",
      "Municipal permit handling for backwater valves",
      "Upfront flat-rate or diagnostic pricing",
      "Clean job-site protection & pressure testing",
    ],
  },
  {
    slug: "electrical",
    name: "Electrical & EV Chargers",
    shortName: "Electrical",
    category: "Interior & Power",
    iconName: "flash",
    tagline:
      "ESA-licensed 200A panel upgrades, Level 2 EV chargers, rewiring & pot lights",
    priceRangeCad: "$220 – $6,500+ CAD",
    responseSla: "Same-day quote matching",
    licenseRequired: "ECRA / ESA Licensed Electrical Contractor",
    rebateNote:
      "ESA Notification of Work & Certificate of Acceptance included.",
    subTasks: [
      "Level 2 EV charger installation",
      "100A to 200A electrical panel upgrade",
      "Knob-and-tube / aluminum wiring remediation",
      "Interior pot lights & lighting design",
      "Basement suite electrical & smoke/CO interconnects",
      "Troubleshooting tripped breakers / outlets",
    ],
    checklist: [
      "Valid ECRA/ESA license number verified",
      "ESA permit filing & inspection sign-off",
      "Utility disconnect coordination (Toronto Hydro, Alectra, etc.)",
      "$2M+ Commercial General Liability & WSIB coverage",
    ],
  },
  {
    slug: "roofing",
    name: "Roofing & Eavestroughs",
    shortName: "Roofing",
    category: "Envelope & Exterior",
    iconName: "home",
    tagline:
      "Shingle replacement, Toronto flat roofs, leak repairs & seamless eavestroughs",
    priceRangeCad: "$350 – $14,000+ CAD",
    responseSla: "24h inspection scheduling",
    licenseRequired: "WSIB Working at Heights & $2M+ CGL",
    subTasks: [
      "Full asphalt shingle roof replacement",
      "Flat roof repair or replacement (EPDM / TPO / 2-ply)",
      "Active roof leak & flashing repair",
      "Seamless eavestroughs, downspouts & leaf guards",
      "Soffit, fascia & attic ventilation upgrade",
      "Skylight replacement & ice-dam prevention",
    ],
    checklist: [
      "Current WSIB Clearance Certificate & Working at Heights",
      "Underlayment, ice/water shield & ventilation breakdown",
      "Magnetic nail sweep & bin disposal included",
      "Manufacturer + workmanship warranty specified",
    ],
  },
  {
    slug: "renovation",
    name: "Renovations & Basements",
    shortName: "Renovations",
    category: "Interior & Power",
    iconName: "hammer",
    tagline:
      "Legal basement suites, kitchens, bathrooms & full-home remodels",
    priceRangeCad: "$6,500 – $95,000+ CAD",
    responseSla: "Matched within 2 business hours",
    licenseRequired: "WSIB, $2M+ CGL & Municipal Trade Compliance",
    subTasks: [
      "Legal basement suite / second unit conversion",
      "Standard basement finishing",
      "Kitchen remodel & cabinetry",
      "Primary or full bathroom renovation",
      "Load-bearing wall removal & open concept",
      "Underpinning & benching",
    ],
    checklist: [
      "Milestone payment schedule — never 100% upfront",
      "Building permit & drawing coordination",
      "Verified ESA electrical & licensed plumbing sub-trades",
      "GTA portfolio & reference review",
    ],
  },
  {
    slug: "waterproofing",
    name: "Waterproofing & Foundation",
    shortName: "Waterproofing",
    category: "Water & Structure",
    iconName: "shield-checkmark",
    tagline:
      "Exterior weeping tile, interior French drains, crack injection & window wells",
    priceRangeCad: "$850 – $18,000+ CAD",
    responseSla: "Same-day site visit booking",
    licenseRequired: "WSIB Insured & Ontario One Call Locate Compliant",
    subTasks: [
      "Exterior foundation waterproofing & weeping tile",
      "Interior perimeter weeping tile & sump basin",
      "Poured concrete crack injection",
      "Window well excavation & drainage",
      "Damp-proofing & mold remediation prep",
    ],
    checklist: [
      "Ontario One Call utility locates prior to digging",
      "Transferable multi-year waterproofing warranty",
      "Interior vs. exterior scope clarity",
      "Soil restoration & hardscape reinstatement details",
    ],
  },
  {
    slug: "windows-doors",
    name: "Windows & Doors",
    shortName: "Windows",
    category: "Envelope & Exterior",
    iconName: "apps",
    tagline:
      "Triple-pane ENERGY STAR windows, entry doors & sliding patio doors",
    priceRangeCad: "$1,800 – $22,000+ CAD",
    responseSla: "24h measurement scheduling",
    licenseRequired: "WSIB Insured & CSA/ENERGY STAR Certified",
    subTasks: [
      "Full-home window replacement",
      "Front entry door & sidelights",
      "Sliding glass or garden patio door",
      "Basement egress window cut-out",
      "Bay or bow window replacement",
    ],
    checklist: [
      "Brick-to-brick vs. retrofit installation comparison",
      "ENERGY STAR Zone 2/3 performance ratings",
      "Exterior aluminum capping & low-expansion foam",
      "Hardware, glass seal & labour warranties",
    ],
  },
  {
    slug: "exterior-concrete",
    name: "Interlock, Concrete & Drainage",
    shortName: "Concrete",
    category: "Envelope & Exterior",
    iconName: "layers",
    tagline:
      "Driveway interlock, re-leveling, concrete walkways, patios & lot grading",
    priceRangeCad: "$1,500 – $25,000+ CAD",
    responseSla: "Quotes matched within 24h",
    licenseRequired: "WSIB Insured & Utility Locate Compliant",
    subTasks: [
      "Interlock driveway installation or lift & re-level",
      "Backyard patio & retaining wall",
      "Concrete porch, steps & walkway pour",
      "Side-yard grading & French drain swales",
      "Polymeric sand & commercial sealing",
    ],
    checklist: [
      "Proper Granular A / HPB base depth for freeze-thaw cycles",
      "Positive drainage slope away from foundation",
      "Municipal curb-cut & widening bylaw awareness",
      "Clear material specs (Unilock, Permacon, or concrete PSI)",
    ],
  },
  {
    slug: "landscaping-snow",
    name: "Landscaping, Lawn & Snow",
    shortName: "Lawn & Snow",
    category: "Property & Maintenance",
    iconName: "leaf",
    tagline:
      "Seasonal lawn care, sodding, garden cleanups & residential snow clearing",
    priceRangeCad: "$120 – $4,800+ CAD",
    responseSla: "Quotes within 2 hours",
    licenseRequired: "WSIB Insured & Commercial Snow Liability",
    subTasks: [
      "Seasonal residential snow plowing & salting",
      "Weekly lawn mowing & edging",
      "Spring / fall yard & leaf cleanup",
      "Fresh sodding & topsoil installation",
      "Hedge trimming, mulching & garden beds",
      "Tree pruning & stump grinding",
    ],
    checklist: [
      "Clear winter trigger depths (e.g. 5 cm) & timing SLA",
      "Pet-safe / concrete-safe de-icing options",
      "WSIB & Commercial General Liability verified",
      "Transparent per-visit or seasonal CAD contract",
    ],
  },
  {
    slug: "painting-drywall",
    name: "Painting & Drywall",
    shortName: "Painting",
    category: "Interior & Power",
    iconName: "color-palette",
    tagline:
      "Interior/exterior painting, drywall hanging, taping & popcorn ceiling removal",
    priceRangeCad: "$450 – $9,500+ CAD",
    responseSla: "Same-day estimate scheduling",
    licenseRequired: "WSIB Insured & $2M+ CGL",
    subTasks: [
      "Interior full-home or multi-room painting",
      "Popcorn / stipple ceiling removal & skim coat",
      "Drywall installation, taping & mudding",
      "Exterior siding, brick & trim painting",
      "Kitchen cabinet spray refinishing",
      "Water-stain / plaster crack repair",
    ],
    checklist: [
      "Low-VOC / zero-VOC paint specs noted",
      "Full floor, furniture & fixture masking protection",
      "Written coat count and prep/sanding scope",
      "WSIB clearance & clean daily wrap-up",
    ],
  },
  {
    slug: "appliance-repair",
    name: "Appliance Repair",
    shortName: "Appliances",
    category: "Mechanical & Climate",
    iconName: "hardware-chip",
    tagline:
      "Same-day fridge, washer, dryer, dishwasher & gas/electric range repair",
    priceRangeCad: "$120 – $580 CAD",
    responseSla: "Same-day / next-day dispatch",
    licenseRequired: "TSSA G2/G3 (Gas Appliances) & Insured Techs",
    subTasks: [
      "Refrigerator or freezer not cooling",
      "Washer leaking or not draining",
      "Dryer not heating (electric or gas)",
      "Dishwasher repair & drainage issue",
      "Oven, cooktop or range repair",
      "Built-in appliance diagnostic",
    ],
    checklist: [
      "Upfront diagnostic fee clarity",
      "TSSA-licensed tech for gas ranges & dryers",
      "OEM replacement parts with warranty",
      "Honest repair-vs-replace cost guidance",
    ],
  },
  {
    slug: "junk-removal",
    name: "Junk Removal & Bin Rentals",
    shortName: "Junk & Bins",
    category: "Property & Maintenance",
    iconName: "trash",
    tagline:
      "Full-service estate/garage cleanouts, renovation debris & driveway bins",
    priceRangeCad: "$180 – $950 CAD",
    responseSla: "Same-day or next-morning pickup",
    licenseRequired: "Ontario MECP Hauling Compliant & Insured",
    subTasks: [
      "Full-service basement or garage junk cleanout",
      "Driveway-friendly disposal bin rental (4–20 yd)",
      "Renovation / drywall / shingle debris haul",
      "Estate & downsizing whole-home clearout",
      "Appliance, mattress & e-waste recycling",
      "Yard waste, soil & concrete disposal",
    ],
    checklist: [
      "Driveway protection boards under bin rollers",
      "Clear weight allowance & overage rate in CAD",
      "Street-permit awareness for tight Toronto lots",
      "Ontario e-waste & metal recycling diversion",
    ],
  },
  {
    slug: "handyman",
    name: "Handyman & Home Maintenance",
    shortName: "Handyman",
    category: "Property & Maintenance",
    iconName: "construct",
    tagline:
      "Punch-list repairs, TV mounting, carpentry, caulking, doors & odd jobs",
    priceRangeCad: "$150 – $1,200 CAD",
    responseSla: "Matched within 1–2 hours",
    licenseRequired: "Background-Checked & WSIB / CGL Insured",
    subTasks: [
      "Multi-item home repair punch list",
      "TV wall mounting, shelving & furniture assembly",
      "Interior door hanging, locks & hardware",
      "Baseboard, casing & trim carpentry",
      "Bathroom caulking, grouting & minor tile fix",
      "Deck board repair, railings & fence post fix",
    ],
    checklist: [
      "Clear hourly rate or flat-rate punch-list estimate",
      "Own commercial tools & fasteners brought on-site",
      "WSIB / General Liability verified",
      "Licensed trade boundaries respected",
    ],
  },
  {
    slug: "garage-doors",
    name: "Garage Doors & Openers",
    shortName: "Garage Doors",
    category: "Envelope & Exterior",
    iconName: "car",
    tagline:
      "Broken torsion springs, cable repair, smart openers & insulated door installs",
    priceRangeCad: "$220 – $5,400+ CAD",
    responseSla: "60–90 min emergency spring dispatch",
    licenseRequired: "WSIB Insured & Certified Door Techs",
    subTasks: [
      "Broken torsion spring or cable emergency",
      "Off-track or noisy garage door repair",
      "Smart Wi-Fi belt-drive opener installation",
      "New insulated garage door replacement",
      "Bottom weather seal & perimeter capping",
    ],
    checklist: [
      "High-cycle oil-tempered springs rated for Ontario winters",
      "Safety sensor & auto-reverse force testing",
      "Old door haul-away & hardware itemized",
      "Parts & spring cycle warranty clearly stated",
    ],
  },
  {
    slug: "pest-wildlife",
    name: "Pest Control & Wildlife Removal",
    shortName: "Pest & Wildlife",
    category: "Property & Maintenance",
    iconName: "bug",
    tagline:
      "Humane raccoon & squirrel eviction, mice exclusion, wasps & carpenter ants",
    priceRangeCad: "$240 – $1,650 CAD",
    responseSla: "Same-day inspection dispatch",
    licenseRequired: "Ontario MECP Licensed Exterminator & Insured",
    subTasks: [
      "Humane raccoon or squirrel attic removal",
      "Mice & rat entry-point exclusion sealing",
      "Roof vent, soffit & chimney wildlife screening",
      "Wasp, hornet & yellowjacket nest removal",
      "Carpenter ant, bed bug or cockroach treatment",
      "Attic sanitation & insulation assessment",
    ],
    checklist: [
      "Ontario MECP Structural Exterminator License",
      "Humane one-way eviction doors (baby-safe)",
      "Heavy-gauge galvanized mesh exclusion warranty",
      "Full roof-line & foundation perimeter inspection",
    ],
  },
];

export function getServiceBySlug(slug: string): GtaService | undefined {
  return GTA_SERVICES.find((s) => s.slug === slug);
}
