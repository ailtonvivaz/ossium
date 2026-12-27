export interface OSSProgram {
  id: string;
  name: string;
  description: string;
  logo: string;
  banner: string;
  region: string;
  duration: string;
  stipend: string | null;
  when: string;
  website: string;
}

const ossPrograms: OSSProgram[] = [
  {
    id: "google-summer-of-code",
    name: "Google Summer of Code",
    description:
      "International program where contributors 18+ are paid by Google to work on open source projects over the summer with mentoring organizations worldwide.",
    logo: "https://summerofcode.withgoogle.com/assets/favicons/apple-touch-icon.png",
    banner: "/oss-program/gsoc.png",
    region: "Global (Remote)",
    duration: "10 to 22 weeks",
    stipend: "Varies by country and project (typically $1,500–$6,600 USD)",
    when: "Org list Jan–Feb; applications Mar–Apr; coding May–Aug",
    website: "https://summerofcode.withgoogle.com/",
  },
  {
    id: "outreachy",
    name: "Outreachy",
    description:
      "Diversity-focused program offering paid remote internships in open source and open science for people from groups underrepresented in technology.",
    logo: "https://www.outreachy.org/media/images/software-freedom-conservancy-square.max-200x200.png",
    banner: "/oss-program/outreachy.png",
    region: "Global (Remote)",
    duration: "3 months",
    stipend: "$7,000 USD internship stipend (plus travel support for some)",
    when: "Two rounds per year: May–Aug and Dec–Mar",
    website: "https://www.outreachy.org/",
  },
  {
    id: "mlh-fellowship",
    name: "MLH Fellowship",
    description:
      "Remote fellowship where students and early-career developers work on real-world open source or production code in small teams (pods) with mentors.",
    logo: "https://fellowship.mlh.com/img/logo-light.svg",
    banner: "/oss-program/mlh.png",
    region: "Global (Remote)",
    duration: "12 weeks",
    stipend: "Paid; up to about $5,000 USD depending on location and track",
    when: "Three batches each year: Spring, Summer, Fall",
    website: "https://fellowship.mlh.io/",
  },
  {
    id: "linux-foundation-mentorship",
    name: "Linux Foundation Mentorship Program",
    description:
      "Mentorship program that matches contributors with maintainers on Linux Foundation projects including the Linux kernel, cloud-native, networking and more.",
    logo: "https://www.linuxfoundation.org/hubfs/LF%20Logo%20White.svg",
    banner: "/oss-program/linux-foundation-mentorship.png",
    region: "Global (Remote)",
    duration: "12 weeks",
    stipend:
      "Stipend tiers based on region; usually in the low thousands of USD",
    when: "Multiple terms per year (Spring, Summer, Fall)",
    website: "https://www.linuxfoundation.org/about/mentorship-programs/",
  },
  {
    id: "summer-of-bitcoin",
    name: "Summer of Bitcoin",
    description:
      "Global online program that introduces university students to Bitcoin open source development and design with experienced mentors in the ecosystem.",
    logo: "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png",
    banner: "/oss-program/summer-of-bitcoin.png",
    region: "Global (Remote)",
    duration: "12 weeks",
    stipend: "Stipend paid in bitcoin (roughly similar to GSoC levels)",
    when: "Student applications around Jan–Feb; program runs May–Aug",
    website: "https://www.summerofbitcoin.org/",
  },
  {
    id: "european-summer-of-code",
    name: "European Summer of Code",
    description:
      "Program that funds interns to work on applied AI and open source research projects with European organizations and research hubs.",
    logo: "https://www.esoc.dev/logo.webp",
    banner: "/oss-program/european-summer-of-code.png",
    region: "Europe (Remote participation often open)",
    duration: "About 3 months per project",
    stipend: "Stipend provided by host organization; amount varies by project",
    when: "Projects released in batches around Mar–Apr",
    website: "https://www.esoc.dev/",
  },
  {
    id: "season-of-kde",
    name: "Season of KDE",
    description:
      "KDE community's mentorship program (similar in style to GSoC) supporting both code and non-code contributions such as design, documentation, websites, and translation.",
    logo: "https://mentorship.kde.org/images/sok.png",
    banner: "/oss-program/season-of-kde.png",
    region: "Global (Remote)",
    duration: "About 3 months",
    stipend: "Unpaid (certificates and KDE swag only)",
    when: "Most editions run roughly January to April",
    website: "https://mentorship.kde.org/sok/",
  },
  {
    id: "processing-foundation-fellowship",
    name: "Processing Foundation Fellowship",
    description:
      "Fellowships that support individuals or small teams building creative coding projects with Processing, p5.js and related software (art, education, social justice themes).",
    logo: "https://processingfoundation.org/content/favicon.png",
    banner: "/oss-program/processing-foundation-fellowship.png",
    region: "Global (Remote)",
    duration: "4-5 months",
    stipend: "$10,000 USD per fellowship",
    when: "Summer, June–October",
    website: "https://processingfoundation.org/fellowships",
  },
  {
    id: "igalia-coding-experience-program",
    name: "Igalia Coding Experience Program",
    description:
      "Summer program by Igalia giving newcomers experience working on open source web engines, browsers, and graphics projects (Chromium, WebKit, Mesa, etc.).",
    logo: "https://www.igalia.com/assets/i/logo.png",
    banner: "/oss-program/igalia-coding-experience-program.png",
    region: "Global (Remote)",
    duration: "Around 12 weeks",
    stipend: "Paid internship-style grant (exact amount varies)",
    when: "Usually runs during summer; applications some months before",
    website: "https://www.igalia.com/coding-experience/",
  },
  {
    id: "fossee-summer-fellowship",
    name: "FOSSEE Summer Fellowship",
    description:
      "Internship and fellowship program at IIT Bombay where students work on Free/Libre and Open Source Software (FOSS) projects used in engineering and science education.",
    logo: "https://fossee.in/sites/all/themes/software_responsive_theme/img/logo.png",
    banner: "/oss-program/fossee-summer-fellowship.png",
    region: "India",
    duration: "6 to 8 weeks",
    stipend:
      "Honorarium paid on successful completion (amount depends on project and performance)",
    when: "Screening tasks around Jan; project work usually May–Jul",
    website: "https://fossee.in/fellowship/2025",
  },
  {
    id: "google-summer-of-earth-engine",
    name: "Google Summer of Earth Engine",
    description:
      "Pilot program (historical) for Indian students to work on Earth Engine based environmental and geospatial projects with research organizations.",
    logo: "https://www.gstatic.com/images/branding/productlogos/sites_2026/v2/ico/sites_2026_16dp.ico",
    banner: "/oss-program/google-summer-of-earth-engine.png",
    region: "India",
    duration: "About 3 months",
    stipend: "Paid stipend plus certificate and swag",
    when: "Held in 2019 (June–August); currently historical",
    website: "https://sites.google.com/view/summerofearthengine/home",
  },
  {
    id: "summer-of-nix",
    name: "Summer of Nix",
    description:
      "NixOS Foundation program where participants work in remote teams to improve the Nix ecosystem, package free and open source software, and contribute to NGI initiatives.",
    logo: "https://avatars.githubusercontent.com/u/64417844?s=48&v=4",
    banner: "/oss-program/summer-of-nix.png",
    region: "Global (Remote)",
    duration: "Around 13 weeks",
    stipend:
      "Base stipend about 3000 EUR for EU residents (adjusted by purchasing power parity for other countries)",
    when: "Applications Apr–Jun; project work Jul–Oct",
    website: "https://github.com/ngi-nix/summer-of-nix",
  },
  {
    id: "redox-summer-of-code",
    name: "Redox Summer of Code",
    description:
      "Redox OS program that uses project donations to fund students and contributors to work on the Redox operating system and its ecosystem (Rust systems programming).",
    logo: "https://www.redox-os.org/img/logo-dark.png",
    banner: "/oss-program/redox-summer-of-code.png",
    region: "Global (Remote)",
    duration: "Varies by project; often similar to a summer term",
    stipend: "Amount varies; paid from donations and negotiated per project",
    when: "Northern hemisphere summer (exact dates agreed individually with mentors)",
    website: "https://www.redox-os.org/rsoc-project-suggestions/",
  },
  {
    id: "advent-of-code",
    name: "Advent of Code",
    description:
      "Annual December programming puzzle event with daily challenges. A fun way to practice problem-solving and learn new languages during the holidays.",
    logo: "https://adventofcode.com/favicon.png",
    banner: "/oss-program/advent-of-code.png",
    region: "Global (Remote)",
    duration: "25 days",
    stipend:
      "No prizes — learning-focused (leaderboard and personal satisfaction)",
    when: "December 1–25, annual",
    website: "https://adventofcode.com/",
  },
  {
    id: "open-source-promotion-plan",
    name: "Open Source Promotion Plan (OSPP)",
    description:
      "Program by the Chinese Academy of Sciences encouraging college students worldwide to participate in the development and maintenance of open source software.",
    logo: "https://summer-ospp.ac.cn/vite.svg",
    banner: "/oss-program/open-source-promotion-plan.png",
    region: "Global (strong focus on Chinese projects)",
    duration: "~3 months",
    stipend: "CNY 8,000–12,000 (approx $1,100–1,700 USD; varies by difficulty)",
    when: "Summer (June–September)",
    website: "https://summer-ospp.ac.cn/",
  },
  {
    id: "jgec-winter-of-code",
    name: "JGEC Winter of Code",
    description:
      "Winter open source program by Jalpaiguri Government Engineering College (JWoC) aimed at introducing students to open source development.",
    logo: "https://www.jwoc.in/images/jwoc-logo-removebg-preview.png",
    banner: "/oss-program/jgec-winter-of-code.png",
    region: "India",
    duration: "~1-2 months",
    stipend: "No stipend (certificates provided)",
    when: "December–January",
    website: "https://www.jwoc.in/",
  },
  {
    id: "open-mainframe-project-mentorship",
    name: "Open Mainframe Project Mentorship",
    description:
      "Mentorship for mainframe and COBOL projects (including Zowe, z/OS) under the Linux Foundation. Part of the LFX Mentorship platform.",
    logo: "https://openmainframeproject.org/wp-content/uploads/sites/14/2022/10/logo.svg",
    banner: "/oss-program/open-mainframe-project-mentorship.png",
    region: "Global (Remote)",
    duration: "12-24 weeks",
    stipend: "3000-6600 USD via LFX (location-based)",
    when: "Part of LFX Mentorship schedule (multiple batches)",
    website: "https://openmainframeproject.org/projects/mentorship/",
  },
  {
    id: "linux-kernel-mentorship",
    name: "Linux Kernel Mentorship",
    description:
      "Structured mentorship opportunity for developers to contribute to the Linux kernel (requires strong C skills). Part of LFX Mentorship.",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/250px-Linux_Foundation_logo_2013.svg.png",
    banner: "/oss-program/linux-kernel-mentorship.png",
    region: "Global (Remote)",
    duration: "12-24 weeks",
    stipend: "3000-6600 USD (via LFX)",
    when: "Multiple terms aligned with LFX schedule",
    website: "https://wiki.linuxfoundation.org/lkmp",
  },
  {
    id: "apertre",
    name: "Apertre 2.0",
    description:
      "30-day open source event organized by the Resourcio Community. Beginner-friendly with prizes, swags, and an environmental focus (plant a tree for contributions).",
    logo: "https://imgs.search.brave.com/AOfSpCaHF4QgIFd6hf3pYV7WbocfgLIoeQc2CQ9BLbM/rs:fit:32:32:1:0/g:ce/aHR0cDovL2Zhdmlj/b25zLnNlYXJjaC5i/cmF2ZS5jb20vaWNv/bnMvOGZkZjBkY2Uz/MmE3MjYxZjg0ZjNj/NjNiZmI5MTRiNWI2/MWViY2FiNDI2MDU3/YzdhMWNjMzFiNzJm/ZDVkM2MwNi9zMmFw/ZXJ0cmUucmVzb3Vy/Y2lvLmluLw",
    banner: "/oss-program/24-pull-requests.png", // Fallback - no apertre.png present; replace when added
    region: "India",
    duration: "30 days",
    stipend: "20K INR prizes + swags",
    when: "March 7 – April 5 (annual)",
    website: "https://s2apertre.resourcio.in/",
  },
  {
    id: "code-for-govtech",
    name: "DMP by C4GT Code for GovTech",
    description:
      "Dedicated Mentoring Program by Code for GovTech (C4GT) focused on building open source digital public goods and government tech projects in India.",
    logo: "http://codeforgoodtech.in/wp-content/uploads/2026/01/cropped-new-header-logo.png",
    banner: "/oss-program/code-for-govtech.png",
    region: "India",
    duration: "2-3 months",
    stipend: "1,00,000 INR (~$1,200 USD)",
    when: "June–August",
    website: "https://codeforgovtech.in/dedicated_mentoring_program/",
  },
  {
    id: "hacktoberfest",
    name: "Hacktoberfest",
    description:
      "A global month-long celebration of open source run by DigitalOcean. Developers of all levels contribute to open source projects and earn digital badges, swag, and tree plantings.",
    logo: "https://hacktoberfest.com/_next/static/media/logo-hacktoberfest-12--nav.0ac01b46.svg",
    banner: "/oss-program/hacktoberfest.png",
    region: "Global (Remote)",
    duration: "1 month",
    stipend:
      "Digital badge, tree planted, swag (for completing the required PRs)",
    when: "October (every year)",
    website: "https://hacktoberfest.com/",
  },
  {
    id: "cncf-mentorship",
    name: "CNCF Mentorship",
    description:
      "Structured mentorship for contributors to work on cloud-native projects such as Kubernetes, Prometheus, Envoy and 100+ other CNCF projects (often via LFX).",
    logo: "https://avatars.githubusercontent.com/u/13455738?s=48&v=4",
    banner: "/oss-program/cncf-mentorship.png",
    region: "Global (Remote)",
    duration: "12-24 weeks",
    stipend: "$3,000–$6,600 USD",
    when: "Spring, Summer, Fall (aligned with LFX schedule)",
    website: "https://github.com/cncf/mentoring",
  },
  {
    id: "iiit-kalyani-winter-of-code",
    name: "IIIT Kalyani Winter of Code",
    description:
      "Open source initiative organized by GDSC IIIT Kalyani to help students get started with open source development.",
    logo: "https://winter-of-code.tech/favicon.ico",
    banner: "/oss-program/iiit-kalyani-winter-of-code.png",
    region: "India",
    duration: "1-2 months",
    stipend: "Certificates",
    when: "December–January",
    website: "https://winter-of-code.tech/",
  },
  {
    id: "build-for-bharat-fellowship",
    name: "Build for Bharat Fellowship",
    description:
      "Fellowship focused on building digital public infrastructure for India. Involves design, data, and GIS projects for government applications.",
    logo: "https://framerusercontent.com/images/JP0YYIoAky6iLus6r4bxL2pFyxw.png?scale-down-to=512&width=1540&height=730",
    banner: "/oss-program/build-for-bharat-fellowship.png",
    region: "India",
    duration: "6 months",
    stipend: "40K INR/month",
    when: "January–June 2026 (check current cycle)",
    website: "https://www.bharatdigital.io/fellowship",
  },
  {
    id: "github-campus-experts",
    name: "GitHub Campus Experts",
    description:
      "Leadership program for university students who want to establish and expand tech communities on their campuses. Participants gain public speaking, leadership skills, and GitHub resources.",
    logo: "https://docs.github.com/assets/cb-345/images/site/favicon.png",
    banner: "/oss-program/github-campus-experts.png",
    region: "Global (Remote)",
    duration: "Ongoing",
    stipend: "Swag, resources, training (no direct cash stipend)",
    when: "Year-round (applications open periodically)",
    website:
      "https://docs.github.com/en/education/about-github-education/use-github-at-your-educational-institution/applying-to-be-a-github-campus-expert",
  },
  {
    id: "24-pull-requests",
    name: "24 Pull Requests",
    description:
      "Yearly initiative to encourage developers to give back to open source during the holiday season by submitting 24 pull requests between December 1st and 24th.",
    logo: "https://24pullrequests.com/assets/logo-e2c6f866b53150cb5c2d0d36ab46a92bf66624a6ca7a713413f6da1df0739358.png",
    banner: "/oss-program/24-pull-requests.png",
    region: "Global (Remote)",
    duration: "24 days",
    stipend: "Swag and recognition",
    when: "December 1–24 (annual)",
    website: "https://24pullrequests.com/",
  },
  {
    id: "fossasia-codeheat",
    name: "FOSSASIA Codeheat",
    description:
      "Coding contest for FOSSASIA projects. Contributors win prizes and recognition by making contributions to FOSSASIA's open source software (continuous/periodic cycles).",
    logo: "https://i0.wp.com/codeheat.org/wp-content/uploads/2025/06/cropped-code-logo.png",
    banner: "/oss-program/fossasia-codeheat.png",
    region: "Global (Remote)",
    duration: "Continuous / periodic (often 2-month cycles)",
    stipend: "Prizes (periodic)",
    when: "Year-round with multiple cycles",
    website: "https://codeheat.org/",
  },
];

export default ossPrograms;
