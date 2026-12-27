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
    name: "Upstash",
    url: "https://upstash.com/?ref=ossium.in",
    logo: "https://thesvg.org/icons/upstash/default.svg",
    description: "Serverless Data",
  },
  {
    name: "Cloudflare",
    url: "https://cloudflare.com/?ref=ossium.in",
    logo: "https://thesvg.org/icons/cloudflare/default.svg",
    description: "Edge Network",
  },
  {
    name: "Your company",
    url: "/contact",
    placeholder: true,
    description: "Advertise",
  },
];
