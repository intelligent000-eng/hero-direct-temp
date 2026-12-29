export interface GtaCity {
  slug: string;
  name: string;
  region:
    | "Toronto"
    | "Peel Region"
    | "York Region"
    | "Halton Region"
    | "Durham Region";
  tagline: string;
  neighbourhoods: string[];
  postalDisplay: string;
  fsaPrefixes: string[];
  samplePostal: string;
  activeProsCount: number;
  avgResponseMinutes: number;
  featuredServices: string[];
}

export const GTA_REGIONS = [
  "All GTA",
  "Toronto",
  "Peel Region",
  "York Region",
  "Halton Region",
  "Durham Region",
] as const;

export const GTA_CITIES: GtaCity[] = [
  {
    slug: "toronto",
    name: "Toronto",
    region: "Toronto",
    tagline: "Downtown, North York, Scarborough, Etobicoke, East York & York",
    neighbourhoods: [
      "Downtown & Harbourfront",
      "The Annex & Yorkville",
      "Riverdale & Leslieville",
      "North York & Willowdale",
      "Etobicoke & Mimico",
      "Scarborough & Agincourt",
    ],
    postalDisplay: "M1B – M9W",
    fsaPrefixes: ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9"],
    samplePostal: "M5V 2T6",
    activeProsCount: 184,
    avgResponseMinutes: 14,
    featuredServices: [
      "hvac",
      "plumbing",
      "electrical",
      "roofing",
      "waterproofing",
      "renovation",
    ],
  },
  {
    slug: "mississauga",
    name: "Mississauga",
    region: "Peel Region",
    tagline: "Port Credit, Erin Mills, Meadowvale, Streetsville & City Centre",
    neighbourhoods: [
      "Port Credit & Lakeview",
      "Lorne Park & Clarkson",
      "Erin Mills & Churchill Meadows",
      "Streetsville & Heartland",
      "City Centre & Cooksville",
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
    featuredServices: [
      "hvac",
      "roofing",
      "plumbing",
      "windows-doors",
      "renovation",
      "exterior-concrete",
    ],
  },
  {
    slug: "brampton",
    name: "Brampton",
    region: "Peel Region",
    tagline: "Bramalea, Heart Lake, Mount Pleasant, Gore Meadows & Downtown",
    neighbourhoods: [
      "Bramalea & Peel Village",
      "Heart Lake & Sandalwood",
      "Mount Pleasant & Credit Valley",
      "Gore Meadows & Castlemore",
    ],
    postalDisplay: "L6P – L7A",
    fsaPrefixes: [
      "L6P", "L6R", "L6S", "L6T", "L6V", "L6W", "L6X", "L6Y", "L6Z", "L7A",
    ],
    samplePostal: "L6R 0X1",
    activeProsCount: 78,
    avgResponseMinutes: 15,
    featuredServices: [
      "renovation",
      "electrical",
      "hvac",
      "plumbing",
      "exterior-concrete",
      "roofing",
    ],
  },
  {
    slug: "markham",
    name: "Markham",
    region: "York Region",
    tagline: "Unionville, Cornell, Milliken, Markham Village & Thornhill East",
    neighbourhoods: [
      "Unionville & Buttonville",
      "Cornell & Greensborough",
      "Berczy & Wismer Commons",
      "Markham Village & Box Grove",
    ],
    postalDisplay: "L3P – L3T, L6B – L6G",
    fsaPrefixes: ["L3P", "L3R", "L3S", "L3T", "L6B", "L6C", "L6E", "L6G"],
    samplePostal: "L3R 9W3",
    activeProsCount: 74,
    avgResponseMinutes: 18,
    featuredServices: [
      "hvac",
      "electrical",
      "windows-doors",
      "roofing",
      "exterior-concrete",
      "plumbing",
    ],
  },
  {
    slug: "vaughan",
    name: "Vaughan",
    region: "York Region",
    tagline: "Woodbridge, Maple, Kleinburg, Thornhill West & Concord",
    neighbourhoods: [
      "Woodbridge & Weston Downs",
      "Maple & Patterson",
      "Kleinburg & Vellore Village",
      "Thornhill (Vaughan)",
    ],
    postalDisplay: "L4H – L4L, L6A",
    fsaPrefixes: ["L4H", "L4J", "L4K", "L4L", "L6A"],
    samplePostal: "L4L 8P5",
    activeProsCount: 69,
    avgResponseMinutes: 17,
    featuredServices: [
      "hvac",
      "exterior-concrete",
      "renovation",
      "electrical",
      "plumbing",
      "waterproofing",
    ],
  },
  {
    slug: "oakville",
    name: "Oakville",
    region: "Halton Region",
    tagline: "Bronte, Glen Abbey, Kerr Village, Joshua Creek & Clearview",
    neighbourhoods: [
      "Old Oakville & Kerr Village",
      "Bronte & West Oak Trails",
      "Glen Abbey & College Park",
      "Joshua Creek & North Oakville",
    ],
    postalDisplay: "L6H – L6M",
    fsaPrefixes: ["L6H", "L6J", "L6K", "L6L", "L6M"],
    samplePostal: "L6J 1H4",
    activeProsCount: 61,
    avgResponseMinutes: 19,
    featuredServices: [
      "roofing",
      "windows-doors",
      "waterproofing",
      "hvac",
      "renovation",
      "electrical",
    ],
  },
  {
    slug: "richmond-hill",
    name: "Richmond Hill",
    region: "York Region",
    tagline: "Oak Ridges, Mill Pond, Bayview Hill, Elgin Mills & Langstaff",
    neighbourhoods: [
      "Oak Ridges & Wilcox Lake",
      "Mill Pond & Crosby",
      "Bayview Hill & Doncrest",
      "Elgin Mills & Richvale",
    ],
    postalDisplay: "L4B – L4E, L4S",
    fsaPrefixes: ["L4B", "L4C", "L4E", "L4S"],
    samplePostal: "L4C 3B5",
    activeProsCount: 54,
    avgResponseMinutes: 18,
    featuredServices: [
      "hvac",
      "waterproofing",
      "plumbing",
      "roofing",
      "electrical",
      "windows-doors",
    ],
  },
  {
    slug: "burlington",
    name: "Burlington",
    region: "Halton Region",
    tagline: "Aldershot, Roseland, Brant Hills, Tyandaga & Alton Village",
    neighbourhoods: [
      "Aldershot & LaSalle",
      "Downtown & Roseland",
      "Brant Hills & Tyandaga",
      "Alton Village & Millcroft",
    ],
    postalDisplay: "L7L – L7T",
    fsaPrefixes: ["L7L", "L7M", "L7N", "L7P", "L7R", "L7S", "L7T"],
    samplePostal: "L7R 2H6",
    activeProsCount: 48,
    avgResponseMinutes: 20,
    featuredServices: [
      "waterproofing",
      "plumbing",
      "hvac",
      "windows-doors",
      "roofing",
      "renovation",
    ],
  },
  {
    slug: "pickering-ajax",
    name: "Pickering & Ajax",
    region: "Durham Region",
    tagline: "Bay Ridges, Pickering Village, Liverpool, Westney & South Ajax",
    neighbourhoods: [
      "Bay Ridges & Frenchman's Bay",
      "Liverpool & Amberlea",
      "Pickering Village",
      "South Ajax & Seaton",
    ],
    postalDisplay: "L1S – L1Z",
    fsaPrefixes: ["L1S", "L1T", "L1V", "L1W", "L1X", "L1Y", "L1Z"],
    samplePostal: "L1V 1B8",
    activeProsCount: 45,
    avgResponseMinutes: 19,
    featuredServices: [
      "hvac",
      "plumbing",
      "roofing",
      "electrical",
      "renovation",
      "exterior-concrete",
    ],
  },
];

export function getCityBySlug(slug: string): GtaCity | undefined {
  return GTA_CITIES.find((c) => c.slug === slug);
}
