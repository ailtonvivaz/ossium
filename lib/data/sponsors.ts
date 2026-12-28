export interface Sponsor {
  name: string;
  url: string;
  logo?: string;
  description?: string;
  placeholder?: boolean;
}

export const sponsors: Sponsor[] = [
  {
    name: "Ryze Hosting",
    url: "https://ryzehosting.com/en/?utm_source=ossium.in&utm_medium=referral&utm_campaign=hosting_sponsor",
    logo: "/sponsors/ryzehosting.png",
    description: "Hosting Sponsor",
  },
  {
    name: "Supabase",
    url: "https://supabase.com/?ref=ossium.in",
    logo: "https://thesvg.org/icons/supabase/default.svg",
    description: "Database",
  },
  {
    name: "DataSite",
    url: "https://datasite.sh/?utm_source=ossium.in&utm_medium=referral&utm_campaign=datasite_sponsor",
    logo: "https://docs.datasite.sh/mintlify-assets/_mintlify/favicons/datasite/zB7qEvIsHjQcAoyt/_generated/favicon/android-chrome-192x192.png",
    description: "Analytics Sponsor",
  },
  {
    name: "ServerOS",
    url: "https://serveros.com/?utm_source=ossium.in&utm_medium=referral&utm_campaign=serveros_sponsor",
    logo: "https://avatars.githubusercontent.com/u/300786045?v=4",
    description: "Infrastructure Sponsor",
  },
  {
    name: "Your company",
    url: "/contact",
    placeholder: true,
    description: "Advertise",
  },
];
