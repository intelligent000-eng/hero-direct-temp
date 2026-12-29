export interface ServiceFaq {
  question: string;
  answer: string;
}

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
  tagline: string;
  description: string;
  priceRangeCad: string;
  responseSla: string;
  licenseRequired: string;
  rebateNote?: string;
  subTasks: string[];
  checklist: string[];
  faqs: ServiceFaq[];
}

export const GTA_SERVICES: GtaService[] = [
  {
    slug: "hvac",
    name: "HVAC & Heat Pumps",
    shortName: "HVAC",
    category: "Mechanical & Climate",
    tagline: "Furnace repair, cold-climate heat pumps, central AC & ductless splits",
    description:
      "Connect with TSSA-certified GTA heating and cooling technicians for no-heat emergencies, high-efficiency furnace replacements, central air conditioning, and cold-climate heat pump installations.",
    priceRangeCad: "$140 – $12,500+ CAD",
    responseSla: "Under 30 mins for emergencies",
    licenseRequired: "TSSA Certified & HRAI Member",
    rebateNote: "Eligible heat pump & hybrid systems may qualify for Ontario / utility efficiency rebates.",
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
      "Manual J / heat-loss load calculation included on replacements",
      "Upfront written quote in CAD before work begins",
      "Parts & labour warranty terms clearly documented",
    ],
    faqs: [
      {
        question: "How quickly can a GTA HVAC hero respond to a no-heat call?",
        answer:
          "Urgent heating requests in Toronto, Peel, York, Halton, and Durham West are prioritized for same-day dispatch, with matched local techs typically calling within 15–30 minutes.",
      },
      {
        question: "Do GTA homes work well with cold-climate heat pumps?",
        answer:
          "Yes. Modern cold-climate inverter heat pumps operate down to -25°C to -30°C and are frequently paired as dual-fuel hybrid setups with existing gas furnaces across the GTA.",
      },
    ],
  },
  {
    slug: "plumbing",
    name: "Plumbing & Drains",
    shortName: "Plumbing",
    category: "Water & Structure",
    tagline: "Emergency leaks, drain snaking, sump pumps, backwater valves & water heaters",
    description:
      "Fast matching with licensed Ontario Master Plumbers for burst pipes, main sewer backups, camera inspections, tankless water heaters, and municipal backwater valve installations.",
    priceRangeCad: "$175 – $5,800+ CAD",
    responseSla: "15–45 mins for active leaks",
    licenseRequired: "Ontario Licensed Plumber (306A) & WSIB",
    rebateNote: "Toronto, Halton & Peel residents may qualify for municipal basement flooding subsidies.",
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
      "Municipal permit handling for backwater valves & main drains",
      "Upfront flat-rate or diagnostic pricing",
      "Clean job-site protection and pressure testing",
    ],
    faqs: [
      {
        question: "Can my plumber help with City of Toronto Basement Flooding Subsidy paperwork?",
        answer:
          "Yes—matched Toronto plumbing specialists routinely pull required permits, install city-approved mainline backwater valves or sump pumps, and provide the itemized invoices needed for subsidy applications.",
      },
      {
        question: "Should I replace older clay drains in Toronto or Mississauga?",
        answer:
          "If tree roots are repeatedly blocking a clay lateral, a camera inspection will confirm whether hydro-jetting, spot repair, or trenchless lining/PVC replacement is most cost-effective.",
      },
    ],
  },
  {
    slug: "electrical",
    name: "Electrical & EV Chargers",
    shortName: "Electrical",
    category: "Interior & Power",
    tagline: "ESA-licensed 200A panel upgrades, Level 2 EV chargers, rewiring & pot lights",
    description:
      "Get matched with ECRA/ESA-licensed electrical contractors for safe, permit-filed residential work—from 100A-to-200A service upgrades and Level 2 EV chargers to knob-and-tube removal.",
    priceRangeCad: "$220 – $6,500+ CAD",
    responseSla: "Same-day quote matching",
    licenseRequired: "ECRA / ESA Licensed Electrical Contractor",
    rebateNote: "ESA Notification of Work & Certificate of Acceptance included by licensed contractors.",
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
      "ESA permit filing & inspection sign-off included",
      "Hydro utility disconnect coordination (Toronto Hydro, Alectra, Oakville Hydro, etc.)",
      "$2M+ Commercial General Liability & WSIB coverage",
    ],
    faqs: [
      {
        question: "Do I need a 200A upgrade to install an EV charger?",
        answer:
          "Not always. If your 100A panel is near capacity, an ESA-licensed electrician can perform a load calculation and either upgrade to 200A or install an approved EV energy management system (load miser).",
      },
      {
        question: "Why does ESA licensing matter in Ontario?",
        answer:
          "In Ontario, only ECRA/ESA-licensed electrical contractors can legally be hired to perform electrical work for homeowners, protecting your home insurance validity and resale inspection.",
      },
    ],
  },
  {
    slug: "roofing",
    name: "Roofing & Eavestroughs",
    shortName: "Roofing",
    category: "Envelope & Exterior",
    tagline: "Shingle replacement, Toronto flat roofs, leak repairs & seamless eavestroughs",
    description:
      "Compare written proposals from WSIB-insured GTA roofers experienced with architectural shingles, modified bitumen/TPO flat roofs, skylight flashing, and seamless aluminum eavestroughs.",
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
      "Current WSIB Clearance Certificate & Working at Heights training",
      "Written breakdown of underlayment, ice/water shield & ventilation",
      "Magnetic nail sweep & bin disposal included",
      "Manufacturer + workmanship warranty specified",
    ],
    faqs: [
      {
        question: "Do matched roofers handle flat roofs on Toronto semis and row houses?",
        answer:
          "Yes—you can specify flat/low-slope roofing in the quote funnel so we only route your request to crews certified in 2-ply modified bitumen, EPDM, or TPO membrane systems.",
      },
      {
        question: "How long does a typical GTA shingle replacement take?",
        answer:
          "Most detached and semi-detached shingle roofs across the GTA are stripped, inspected for decking rot, and re-roofed in 1 to 2 days depending on roof pitch and weather.",
      },
    ],
  },
  {
    slug: "renovation",
    name: "Renovations & Basements",
    shortName: "Renovations",
    category: "Interior & Power",
    tagline: "Legal basement suites, kitchens, bathrooms & full-home remodels",
    description:
      "Plan your renovation with vetted GTA general contractors who handle municipal drawings, structural permits, legal second suites, custom kitchens, and bathroom remodels.",
    priceRangeCad: "$6,500 – $95,000+ CAD",
    responseSla: "Matched within 2 business hours",
    licenseRequired: "WSIB, $2M+ CGL & Municipal Trade Compliance",
    subTasks: [
      "Legal basement suite / second unit conversion",
      "Standard basement finishing",
      "Kitchen remodel & cabinetry",
      "Primary or full bathroom renovation",
      "Load-bearing wall removal & main floor open concept",
      "Underpinning & benching",
    ],
    checklist: [
      "Milestone payment schedule—never 100% upfront",
      "Building permit & architectural drawing coordination when required",
      "Sub-trades (ESA electrical / licensed plumbing) verified",
      "GTA reference projects & portfolio review",
    ],
    faqs: [
      {
        question: "Can Hero.direct match me with heroes for a legal basement apartment?",
        answer:
          "Yes. Select 'Legal basement suite' in our quote funnel and we route your project to GTA contractors experienced with egress windows, fire separation, and municipal ARU registration.",
      },
    ],
  },
  {
    slug: "waterproofing",
    name: "Waterproofing & Foundation",
    shortName: "Waterproofing",
    category: "Water & Structure",
    tagline: "Exterior weeping tile, interior French drains, crack injection & window wells",
    description:
      "Stop basement dampness and foundation seepage permanently with GTA waterproofing specialists offering exterior excavation & membrane sealing, interior weeping systems, and epoxy/polyurethane injections.",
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
      "Ontario One Call utility locates before any excavation",
      "Transferable multi-year waterproofing warranty",
      "Clear explanation of interior vs. exterior pros & cons",
      "Soil restoration and hardscape reinstatement details",
    ],
    faqs: [
      {
        question: "When should I choose exterior waterproofing vs. an interior weeping tile?",
        answer:
          "Exterior waterproofing stops water before it enters the foundation wall and is ideal when accessible; interior systems are often chosen for tight zero-lot-line Toronto semis where exterior digging isn't feasible.",
      },
    ],
  },
  {
    slug: "windows-doors",
    name: "Windows & Doors",
    shortName: "Windows & Doors",
    category: "Envelope & Exterior",
    tagline: "Triple-pane ENERGY STAR windows, entry doors & sliding patio doors",
    description:
      "Upgrade comfort and curb appeal with Canadian-made ENERGY STAR Zone 2/3 windows and insulated entry doors installed by experienced GTA window crews.",
    priceRangeCad: "$1,800 – $22,000+ CAD",
    responseSla: "24h measurement scheduling",
    licenseRequired: "WSIB Insured & CSA/ENERGY STAR Certified Products",
    subTasks: [
      "Full-home window replacement",
      "Front entry door & sidelights",
      "Sliding glass or garden patio door",
      "Basement egress window cut-out",
      "Bay or bow window replacement",
    ],
    checklist: [
      "Brick-to-brick vs. retrofit installation options compared",
      "ENERGY STAR climate-zone performance ratings",
      "Exterior aluminum capping & low-expansion foam sealing",
      "Hardware, glass seal & installation warranties",
    ],
    faqs: [
      {
        question: "Should I pick brick-to-brick or frame-in-frame retrofit installation?",
        answer:
          "Brick-to-brick replaces the full wood frame and brickmould—best for older GTA homes with drafty or rotted frames—while retrofit fits inside healthy existing frames at a lower cost.",
      },
    ],
  },
  {
    slug: "exterior-concrete",
    name: "Interlock, Concrete & Drainage",
    shortName: "Exterior & Concrete",
    category: "Envelope & Exterior",
    tagline: "Driveway interlock, re-leveling, concrete walkways, patios & lot grading",
    description:
      "Restore sunken interlock driveways, pour frost-resistant concrete steps and walkways, or re-grade side yards across the GTA with vetted hardscaping contractors.",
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
      "Proper base excavation depth (HPB / Granular A compaction) for Ontario freeze-thaw cycles",
      "Positive slope away from foundation walls",
      "Municipal curb-cut / driveway widening bylaw awareness",
      "Clear material specs (Unilock, Permacon, Techo-Bloc, or poured concrete PSI)",
    ],
    faqs: [
      {
        question: "Why does interlock sink in the GTA?",
        answer:
          "Shallow base preparation or clay soil moisture expansion during Ontario freeze-thaw cycles causes shifting. Proper 8–12 inch compacted gravel bases prevent rutting.",
      },
    ],
  },
  {
    slug: "landscaping-snow",
    name: "Landscaping, Lawn & Snow",
    shortName: "Lawn & Snow",
    category: "Property & Maintenance",
    tagline: "Seasonal lawn care, sodding, garden cleanups & residential snow clearing",
    description:
      "Match with reliable GTA property crews for weekly lawn maintenance, spring/fall cleanups, fresh sodding, hedge trimming, and winter snow plowing & salting contracts.",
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
      "Clear winter trigger depths (e.g., 5 cm accumulation) & timing SLA",
      "Pet-safe / concrete-safe de-icing options specified",
      "WSIB & Commercial General Liability verified",
      "Transparent per-visit or seasonal CAD contract terms",
    ],
    faqs: [
      {
        question: "When should GTA homeowners book winter snow removal?",
        answer:
          "Seasonal driveway & walkway contracts fill up quickly in October and November across York, Peel, and Toronto, though per-storm clearing is often available mid-winter.",
      },
    ],
  },
  {
    slug: "painting-drywall",
    name: "Painting & Drywall",
    shortName: "Painting & Drywall",
    category: "Interior & Power",
    tagline: "Interior/exterior painting, drywall hanging, taping & popcorn ceiling removal",
    description:
      "Connect with detail-oriented GTA painters and drywall finishers for whole-home repaints, smooth-ceiling conversions, drywall patching, cabinet refinishing, and exterior trim.",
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
      "Low-VOC / zero-VOC paint specs (Benjamin Moore / Sherwin-Williams) noted",
      "Full floor, furniture & fixture masking protection",
      "Written coat count and prep/sanding scope included",
      "WSIB clearance & clean daily wrap-up",
    ],
    faqs: [
      {
        question: "Do GTA painters handle older lath-and-plaster walls?",
        answer:
          "Yes—many downtown Toronto and older Mississauga homes have plaster walls requiring fiberglass mesh tape and multi-stage skim coating before priming.",
      },
    ],
  },
  {
    slug: "appliance-repair",
    name: "Appliance Repair",
    shortName: "Appliance Repair",
    category: "Mechanical & Climate",
    tagline: "Same-day fridge, washer, dryer, dishwasher & gas/electric range repair",
    description:
      "Fast dispatch for licensed GTA appliance technicians repairing refrigerators, front-load washers, dryers, dishwashers, and induction or gas ranges.",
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
      "Upfront diagnostic fee (often waived toward approved repair)",
      "TSSA-licensed technician for natural gas ranges & dryers",
      "OEM replacement parts with 90-day to 1-year warranty",
      "Honest repair-vs-replace cost guidance",
    ],
    faqs: [
      {
        question: "Do technicians carry common parts for GTA service calls?",
        answer:
          "Most matched techs stock high-failure igniters, pumps, heating elements, and thermostats for Whirlpool, LG, Samsung, Bosch, GE, and Miele models to finish in one visit.",
      },
    ],
  },
  {
    slug: "junk-removal",
    name: "Junk Removal & Bin Rentals",
    shortName: "Junk & Bins",
    category: "Property & Maintenance",
    tagline: "Full-service estate/garage cleanouts, renovation debris & driveway bins",
    description:
      "Book fast GTA junk hauling crews or driveway-safe disposal bins (4 to 20 yards) for renovation debris, basement cleanouts, furniture disposal, and yard waste.",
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
      "Driveway protection boards placed under bin rollers",
      "Clear weight allowance & overage rate in CAD",
      "Municipal street-permit awareness for tight Toronto lots",
      "Donation & Ontario e-waste/metal recycling diversion",
    ],
    faqs: [
      {
        question: "Should I pick full-service junk removal or a bin rental?",
        answer:
          "Choose full-service hauling when you want a crew to carry heavy items from basements or tight Toronto lanes; choose a bin when loading renovation debris over several days.",
      },
    ],
  },
  {
    slug: "handyman",
    name: "Handyman & Home Maintenance",
    shortName: "Handyman",
    category: "Property & Maintenance",
    tagline: "Punch-list repairs, TV mounting, carpentry, caulking, doors & odd jobs",
    description:
      "Knock out your home repair checklist with dependable, insured GTA handymen for interior door adjustments, trim carpentry, drywall patches, shelving, caulking, and pre-sale prep.",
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
      "WSIB / General Liability coverage verified",
      "Scope boundaries respected (ESA/306A work routed to licensed trades)",
    ],
    faqs: [
      {
        question: "Can I bundle 4 or 5 small repairs into one visit?",
        answer:
          "Yes—list all items in Step 3 of our quote funnel so matched GTA handymen can quote a half-day or full-day flat rate.",
      },
    ],
  },
  {
    slug: "garage-doors",
    name: "Garage Doors & Openers",
    shortName: "Garage Doors",
    category: "Envelope & Exterior",
    tagline: "Broken torsion springs, cable repair, smart openers & insulated door installs",
    description:
      "Fast same-day GTA service for snapped torsion springs, off-track doors, quiet belt-drive smart openers, weatherstripping, and R-16+ insulated steel or carriage garage doors.",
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
      "High-cycle oil-tempered torsion springs rated for Ontario winters",
      "Safety sensor & auto-reverse force testing included",
      "Old door haul-away & hardware replacement itemized",
      "Parts & spring cycle warranty clearly stated",
    ],
    faqs: [
      {
        question: "Why do garage door springs snap so often in GTA winters?",
        answer:
          "Cold snaps in January and February make metal torsion springs brittle while increasing friction on unlubricated rollers. Upgrading to 25,000+ cycle springs doubles lifespan.",
      },
    ],
  },
  {
    slug: "pest-wildlife",
    name: "Pest Control & Wildlife Removal",
    shortName: "Pest & Wildlife",
    category: "Property & Maintenance",
    tagline: "Humane raccoon & squirrel eviction, mice exclusion, wasps & carpenter ants",
    description:
      "Humane, licensed GTA pest and wildlife specialists for attic raccoon or squirrel removal, one-way door installation, galvanized steel soffit screening, mice proofing, and wasp/ant treatments.",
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
      "Ontario Ministry of the Environment (MECP) Structural Exterminator License",
      "Humane one-way eviction doors (baby-safe during spring/summer)",
      "Heavy-gauge galvanized mesh exclusion warranty",
      "Full exterior roof-line & foundation perimeter inspection",
    ],
    faqs: [
      {
        question: "How do GTA wildlife heroes keep raccoons from coming back?",
        answer:
          "Heroes install a humane one-way exit door over the main entry and reinforce vulnerable roof vents, plumbing stacks, and soffit intersections with heavy-gauge galvanized steel mesh.",
      },
    ],
  },
];

export function getServiceBySlug(slug: string): GtaService | undefined {
  return GTA_SERVICES.find((s) => s.slug === slug);
}
