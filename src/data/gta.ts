export interface GtaCity {
  slug: string;
  name: string;
  region: "Toronto" | "Peel Region" | "York Region" | "Halton Region" | "Durham Region";
  tagline: string;
  description: string;
  neighbourhoods: string[];
  postalDisplay: string;
  fsaPrefixes: string[];
  samplePostal: string;
  activeProsCount: number;
  avgResponseMinutes: number;
  topHousingTypes: string;
  localInsightTitle: string;
  localInsightBody: string;
  featuredServices: string[];
}

export const GTA_CITIES: GtaCity[] = [
  {
    slug: "toronto",
    name: "Toronto",
    region: "Toronto",
    tagline: "Downtown, North York, Scarborough, Etobicoke, East York & York",
    description:
      "From century brick semis in Riverdale and The Annex to high-rise condos downtown and post-war detached homes in North York and Scarborough, Hero.direct matches Toronto homeowners with licensed trades familiar with City of Toronto permits and older housing stock.",
    neighbourhoods: [
      "Downtown & Harbourfront",
      "The Annex & Yorkville",
      "Riverdale & Leslieville",
      "High Park & Bloor West",
      "North York & Willowdale",
      "Etobicoke & Mimico",
      "Scarborough & Agincourt",
      "East York & The Beaches",
    ],
    postalDisplay: "M1B – M9W",
    fsaPrefixes: ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9"],
    samplePostal: "M5V 2T6",
    activeProsCount: 184,
    avgResponseMinutes: 14,
    topHousingTypes: "Century brick semis, row houses, infill detached, and condos",
    localInsightTitle: "Toronto Permits, Flat Roofs & Basement Subsidies",
    localInsightBody:
      "Toronto homes frequently involve narrow lot access, flat/low-slope roofs, older 100A electrical panels, or clay sewer laterals. Eligible homeowners can also tap into the City of Toronto Basement Flooding Protection Subsidy Program for backwater valves and sump pumps.",
    featuredServices: ["hvac", "plumbing", "electrical", "roofing", "waterproofing", "renovation"],
  },
  {
    slug: "mississauga",
    name: "Mississauga",
    region: "Peel Region",
    tagline: "Port Credit, Erin Mills, Meadowvale, Streetsville & City Centre",
    description:
      "Connect with vetted Peel Region contractors experienced across Mississauga's mix of lakeside custom homes in Lorne Park and Port Credit, 1980s–90s detached subdivisions in Erin Mills and Meadowvale, and modern Square One condos.",
    neighbourhoods: [
      "Port Credit & Lakeview",
      "Lorne Park & Clarkson",
      "Erin Mills & Churchill Meadows",
      "Meadowvale & Lisgar",
      "Streetsville & Heartland",
      "City Centre & Cooksville",
      "Malton & Applewood",
    ],
    postalDisplay: "L4T – L5W",
    fsaPrefixes: [
      "L4T", "L4V", "L4W", "L4X", "L4Y", "L4Z",
      "L5A", "L5B", "L5C", "L5E", "L5G", "L5H",
      "L5J", "L5K", "L5L", "L5M", "L5N", "L5P",
      "L5R", "L5S", "L5T", "L5V", "L5W",
    ],
    samplePostal: "L5B 1M2",
    activeProsCount: 96,
    avgResponseMinutes: 16,
    topHousingTypes: "1970s–2000s detached homes, lakeside custom builds, and townhomes",
    localInsightTitle: "Peel Region Sizing, Trees & Basement Suites",
    localInsightBody:
      "Many Mississauga subdivisions built in the 1980s and 1990s are reaching peak replacement cycles for furnaces, shingles, and windows—and mature tree canopies in Clarkson and Streetsville make root-intrusion drain inspections and eavestrough protection essential.",
    featuredServices: ["hvac", "roofing", "plumbing", "windows-doors", "renovation", "exterior-concrete"],
  },
  {
    slug: "brampton",
    name: "Brampton",
    region: "Peel Region",
    tagline: "Bramalea, Heart Lake, Mount Pleasant, Gore Meadows & Downtown",
    description:
      "Fast quotes from Peel-licensed HVAC, electrical, plumbing, and renovation heroes serving Brampton homeowners—from legal second-suite conversions to high-efficiency furnace and EV charger installations.",
    neighbourhoods: [
      "Bramalea & Peel Village",
      "Heart Lake & Sandalwood",
      "Mount Pleasant & Credit Valley",
      "Gore Meadows & Castlemore",
      "Downtown Brampton",
      "Fletcher's Meadow & Sheridan",
    ],
    postalDisplay: "L6P – L7A",
    fsaPrefixes: ["L6P", "L6R", "L6S", "L6T", "L6V", "L6W", "L6X", "L6Y", "L6Z", "L7A"],
    samplePostal: "L6R 0X1",
    activeProsCount: 78,
    avgResponseMinutes: 15,
    topHousingTypes: "Two-storey detached homes, semis, and multi-generational residences",
    localInsightTitle: "Brampton Second-Suite & Electrical Upgrade Demand",
    localInsightBody:
      "Brampton leads Peel Region in registered basement apartments and multi-family upgrades. Hero.direct routes basement, egress window, ESA electrical panel, and separate-zone HVAC requests directly to contractors familiar with City of Brampton ARU registration.",
    featuredServices: ["renovation", "electrical", "hvac", "plumbing", "exterior-concrete", "roofing"],
  },
  {
    slug: "markham",
    name: "Markham",
    region: "York Region",
    tagline: "Unionville, Cornell, Milliken, Markham Village & Thornhill East",
    description:
      "Matched quotes from York Region trades serving Markham's heritage districts, master-planned Cornell townhomes, and executive detached properties across Unionville, Berczy, and Angus Glen.",
    neighbourhoods: [
      "Unionville & Buttonville",
      "Cornell & Greensborough",
      "Milliken & Middlefield",
      "Berczy & Wismer Commons",
      "Markham Village & Box Grove",
      "Thornhill (Markham) & German Mills",
    ],
    postalDisplay: "L3P – L3T, L6B – L6G",
    fsaPrefixes: ["L3P", "L3R", "L3S", "L3T", "L6B", "L6C", "L6E", "L6G"],
    samplePostal: "L3R 9W3",
    activeProsCount: 74,
    avgResponseMinutes: 18,
    topHousingTypes: "Executive detached homes, heritage properties, and lane townhomes",
    localInsightTitle: "Heat Pumps, EV Chargers & Custom Exteriors in Markham",
    localInsightBody:
      "Markham homeowners frequently combine cold-climate heat pump retrofits with 200A ESA service upgrades for dual EV chargers, alongside interlock driveway restoration and triple-pane window replacements.",
    featuredServices: ["hvac", "electrical", "windows-doors", "roofing", "exterior-concrete", "plumbing"],
  },
  {
    slug: "vaughan",
    name: "Vaughan",
    region: "York Region",
    tagline: "Woodbridge, Maple, Kleinburg, Thornhill West & Concord",
    description:
      "Vetted York Region contractors for Woodbridge, Maple, Kleinburg, and Thornhill—specializing in full-home mechanicals, luxury basement finishing, interlocking stone, and roof/waterproofing work.",
    neighbourhoods: [
      "Woodbridge & Weston Downs",
      "Maple & Patterson",
      "Kleinburg & Vellore Village",
      "Thornhill (Vaughan)",
      "Concord & Vaughan Metropolitan Centre",
    ],
    postalDisplay: "L4H – L4L, L6A",
    fsaPrefixes: ["L4H", "L4J", "L4K", "L4L", "L6A"],
    samplePostal: "L4L 8P5",
    activeProsCount: 69,
    avgResponseMinutes: 17,
    topHousingTypes: "Large detached estates, brick executive homes, and new urban townhomes",
    localInsightTitle: "High-Capacity Mechanicals & Interlock Care in Vaughan",
    localInsightBody:
      "Larger square-footage homes in Woodbridge, Patterson, and Kleinburg benefit from properly balanced dual-zone HVAC systems, tankless recirculation loops, and freeze-thaw resistant interlock & drainage grading.",
    featuredServices: ["hvac", "exterior-concrete", "renovation", "electrical", "plumbing", "waterproofing"],
  },
  {
    slug: "oakville",
    name: "Oakville",
    region: "Halton Region",
    tagline: "Bronte, Glen Abbey, Kerr Village, Joshua Creek & Clearview",
    description:
      "Work with Halton-trusted trades who understand Oakville's mix of lakefront custom properties, mature Glen Abbey residences, and new North Oakville developments.",
    neighbourhoods: [
      "Old Oakville & Kerr Village",
      "Bronte & West Oak Trails",
      "Glen Abbey & College Park",
      "Joshua Creek & Iroquois Ridge",
      "Clearview & Eastlake",
      "North Oakville (Preserve / Rural Oakville)",
    ],
    postalDisplay: "L6H – L6M",
    fsaPrefixes: ["L6H", "L6J", "L6K", "L6L", "L6M"],
    samplePostal: "L6J 1H4",
    activeProsCount: 61,
    avgResponseMinutes: 19,
    topHousingTypes: "Custom luxury homes, mature detached subdivisions, and lakefront lots",
    localInsightTitle: "Oakville Heritage Standards & Lakefront Weathering",
    localInsightBody:
      "Proximity to Lake Ontario drives higher wind and moisture exposure on roofing, siding, and window seals in Bronte and Eastlake, while older tree-lined streets often call for careful foundation waterproofing and sump backup protection.",
    featuredServices: ["roofing", "windows-doors", "waterproofing", "hvac", "renovation", "electrical"],
  },
  {
    slug: "richmond-hill",
    name: "Richmond Hill",
    region: "York Region",
    tagline: "Oak Ridges, Mill Pond, Bayview Hill, Elgin Mills & Langstaff",
    description:
      "Local quote matching for Richmond Hill homeowners across Oak Ridges, Bayview Hill, and Mill Pond—covering furnace/heat pump installs, plumbing, roofing, and custom interior renovations.",
    neighbourhoods: [
      "Oak Ridges & Wilcox Lake",
      "Mill Pond & Crosby",
      "Bayview Hill & Doncrest",
      "Jefferson & Rouge Woods",
      "Elgin Mills & Richvale",
    ],
    postalDisplay: "L4B – L4E, L4S",
    fsaPrefixes: ["L4B", "L4C", "L4E", "L4S"],
    samplePostal: "L4C 3B5",
    activeProsCount: 54,
    avgResponseMinutes: 18,
    topHousingTypes: "Detached family homes, ravine lots, and executive townhomes",
    localInsightTitle: "Moraine Grading, Sump Pumps & Cold-Climate HVAC",
    localInsightBody:
      "Oak Ridges Moraine elevations and ravine-adjacent lots make reliable perimeter drainage, battery-backup sump pumps, and properly sized high-efficiency heating critical through York Region winters.",
    featuredServices: ["hvac", "waterproofing", "plumbing", "roofing", "electrical", "windows-doors"],
  },
  {
    slug: "burlington",
    name: "Burlington",
    region: "Halton Region",
    tagline: "Aldershot, Roseland, Brant Hills, Tyandaga & Alton Village",
    description:
      "Connect directly with Halton trades serving Burlington from Aldershot and downtown lakeshore neighbourhoods up to Millcroft, Headon Forest, and Alton Village.",
    neighbourhoods: [
      "Aldershot & LaSalle",
      "Downtown & Roseland",
      "Brant Hills & Tyandaga",
      "Millcroft & Tansley",
      "Alton Village & Orchard",
    ],
    postalDisplay: "L7L – L7T",
    fsaPrefixes: ["L7L", "L7M", "L7N", "L7P", "L7R", "L7S", "L7T"],
    samplePostal: "L7R 2H6",
    activeProsCount: 48,
    avgResponseMinutes: 20,
    topHousingTypes: "Mid-century sidesplits, executive subdivisions, and lakeshore homes",
    localInsightTitle: "Halton Region Basement Flooding & Window Retrofits",
    localInsightBody:
      "Halton Region offers basement flooding prevention subsidies for eligible downspout disconnections, backwater valves, and weeping tile repairs—paired with strong demand for modern heat pumps and window upgrades in 1970s sidesplits.",
    featuredServices: ["waterproofing", "plumbing", "hvac", "windows-doors", "roofing", "renovation"],
  },
  {
    slug: "pickering-ajax",
    name: "Pickering & Ajax",
    region: "Durham Region",
    tagline: "Bay Ridges, Pickering Village, Liverpool, Westney Heights & South Ajax",
    description:
      "Get matched with Durham-West home service heroes serving Pickering and Ajax—from quick emergency plumbing and HVAC calls to full roof replacements, EV chargers, and basement finishing.",
    neighbourhoods: [
      "Bay Ridges & Frenchman's Bay",
      "Liverpool & Amberlea",
      "Pickering Village & Westney Heights",
      "South Ajax & Lakeside",
      "Seaton & Duffin Heights",
    ],
    postalDisplay: "L1S – L1Z",
    fsaPrefixes: ["L1S", "L1T", "L1V", "L1W", "L1X", "L1Y", "L1Z"],
    samplePostal: "L1V 1B8",
    activeProsCount: 45,
    avgResponseMinutes: 19,
    topHousingTypes: "Family detached homes, lakeside properties, and Seaton new builds",
    localInsightTitle: "Durham West Growth & Lakefront Comfort",
    localInsightBody:
      "With rapid residential growth in Seaton alongside established waterfront homes in Bay Ridges and South Ajax, Hero.direct connects you with Durham-based crews without paying downtown travel surcharges.",
    featuredServices: ["hvac", "plumbing", "roofing", "electrical", "renovation", "exterior-concrete"],
  },
];

export function getCityBySlug(slug: string): GtaCity | undefined {
  return GTA_CITIES.find((c) => c.slug === slug);
}
