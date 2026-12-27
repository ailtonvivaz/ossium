"use client";

import Container, { SECTION_Y } from "@/components/ui/Container";
import DashedFrame, {
  ColumnDivider,
  DashedEdge,
} from "@/components/landing/DashedFrame";
import SectionHeading from "@/components/landing/SectionHeading";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

const AUTO_MS = 5500;

type Testimonial = {
  id: string;
  name: string;
  handle: string;
  quote: string;
  avatar: string;
  href: string;
};

/**
 * Real community feedback from X — all posts from Testimonials.txt (42).
 */
const testimonials: Testimonial[] = [
  {
    id: "2062775601669505418",
    name: "Ajay",
    handle: "ajay_2512x",
    quote: "Amazing build bro 🔥",
    avatar: "/testimonials/avatars/ajay_2512x.jpg",
    href: "https://x.com/ajay_2512x/status/2062775601669505418",
  },
  {
    id: "2062962335942324547",
    name: "Kapilansh",
    handle: "kapilansh_twt",
    quote: "W king, keep goingg",
    avatar: "/testimonials/avatars/kapilansh_twt.jpg",
    href: "https://x.com/kapilansh_twt/status/2062962335942324547",
  },
  {
    id: "2062784016022167654",
    name: "Alfin",
    handle: "AlfinCodes",
    quote: "UI is extremely good man.",
    avatar: "/testimonials/avatars/AlfinCodes.jpg",
    href: "https://x.com/AlfinCodes/status/2062784016022167654",
  },
  {
    id: "2062800608042860881",
    name: "Aditya Pattanayak",
    handle: "AdityaPat_",
    quote:
      "I love the way you have designed the UI — this is sick. Already signed up, will be immensely helpful in the longer run.",
    avatar: "/testimonials/avatars/AdityaPat_.jpg",
    href: "https://x.com/AdityaPat_/status/2062800608042860881",
  },
  {
    id: "2062796418751050186",
    name: "Alok Gupta",
    handle: "Alok_0x",
    quote: "UI is extremely good.",
    avatar: "/testimonials/avatars/Alok_0x.jpg",
    href: "https://x.com/Alok_0x/status/2062796418751050186",
  },
  {
    id: "2009988469284872288",
    name: "Adit",
    handle: "Adidotdev",
    quote: "Awesome work guys — Paras and Manish 🥂",
    avatar: "/testimonials/avatars/Adidotdev.jpg",
    href: "https://x.com/Adidotdev/status/2009988469284872288",
  },
  {
    id: "2007070982205510065",
    name: "Sk Akram",
    handle: "akramcodez",
    quote: "Ossium is awesome bruh — keep going.",
    avatar: "/testimonials/avatars/akramcodez.jpg",
    href: "https://x.com/akramcodez/status/2007070982205510065",
  },
  {
    id: "2001308086259089411",
    name: "Kritika",
    handle: "kritikakodes",
    quote: "Ossium, really great product — keep going Manish.",
    avatar: "/testimonials/avatars/kritikakodes.jpg",
    href: "https://x.com/kritikakodes/status/2001308086259089411",
  },
  {
    id: "2001270469652328576",
    name: "Vishal",
    handle: "Vixhal",
    quote: "Amazing.",
    avatar: "/testimonials/avatars/Vixhal.jpg",
    href: "https://x.com/Vixhal/status/2001270469652328576",
  },
  {
    id: "2001378897775255858",
    name: "Karthik",
    handle: "kartikktwt",
    quote: "Bro that's such a W product.",
    avatar: "/testimonials/avatars/kartikktwt.jpg",
    href: "https://x.com/kartikktwt/status/2001378897775255858",
  },
  {
    id: "2001294460232057168",
    name: "Pankaj Kumar",
    handle: "pankajkumar_dev",
    quote: "Amazing.",
    avatar: "/testimonials/avatars/pankajkumar_dev.jpg",
    href: "https://x.com/pankajkumar_dev/status/2001294460232057168",
  },
  {
    id: "2001306003267068353",
    name: "Manpreet",
    handle: "m4npreet006",
    quote: "Wow, it's really helpful for me.",
    avatar: "/testimonials/avatars/m4npreet006.jpg",
    href: "https://x.com/m4npreet006/status/2001306003267068353",
  },
  {
    id: "2003122264771084441",
    name: "Nikhil",
    handle: "nikhil_py",
    quote: "Thanks bhaiya — I needed it the most!",
    avatar: "/testimonials/avatars/nikhil_py.jpg",
    href: "https://x.com/nikhil_py/status/2003122264771084441",
  },
  {
    id: "2001279079669174358",
    name: "Zuhaib Hanfi",
    handle: "ZuhaibHanfi",
    quote: "Wow thanks dude :) useful stuff.",
    avatar: "/testimonials/avatars/ZuhaibHanfi.jpg",
    href: "https://x.com/ZuhaibHanfi/status/2001279079669174358",
  },
  {
    id: "2001725366013239740",
    name: "Omkar",
    handle: "psomkarbuilds",
    quote: "Great project bro 👏",
    avatar: "/testimonials/avatars/psomkarbuilds.jpg",
    href: "https://x.com/psomkarbuilds/status/2001725366013239740",
  },
  {
    id: "2001281821569646868",
    name: "Pikachu",
    handle: "pikachu_irl",
    quote: "Damn, much needed.",
    avatar: "/testimonials/avatars/pikachu_irl.jpg",
    href: "https://x.com/pikachu_irl/status/2001281821569646868",
  },
  {
    id: "2001272218941272566",
    name: "Adit",
    handle: "Adidotdev",
    quote: "Great work dude ⚡🚀",
    avatar: "/testimonials/avatars/Adidotdev.jpg",
    href: "https://x.com/Adidotdev/status/2001272218941272566",
  },
  {
    id: "2001268946130137561",
    name: "Dharmvir",
    handle: "dharmvir_",
    quote: "Awesome product 👏",
    avatar: "/testimonials/avatars/dharmvir_.jpg",
    href: "https://x.com/dharmvir_/status/2001268946130137561",
  },
  {
    id: "2001266165084229983",
    name: "Vedant Anand",
    handle: "Vedantsx",
    quote: "GGs — great product bro!!! 🚀",
    avatar: "/testimonials/avatars/Vedantsx.jpg",
    href: "https://x.com/Vedantsx/status/2001266165084229983",
  },
  {
    id: "2001288178842661254",
    name: "Devster",
    handle: "devsterxyz",
    quote: "Damn this is a really useful tool.",
    avatar: "/testimonials/avatars/devsterxyz.jpg",
    href: "https://x.com/devsterxyz/status/2001288178842661254",
  },
  {
    id: "2001304189901607117",
    name: "Swaraj",
    handle: "SwaDotDev",
    quote: "Crazyy Manish bhai.",
    avatar: "/testimonials/avatars/SwaDotDev.jpg",
    href: "https://x.com/SwaDotDev/status/2001304189901607117",
  },
  {
    id: "2001287426946502704",
    name: "Ashutosh",
    handle: "Ashutosh_7x7",
    quote: "Pretty great stuff — congrats on the launch.",
    avatar: "/testimonials/avatars/Ashutosh_7x7.jpg",
    href: "https://x.com/Ashutosh_7x7/status/2001287426946502704",
  },
  {
    id: "2001329213811687514",
    name: "Arnav Sharma",
    handle: "Bokinsha",
    quote: "Cool landing page bro.",
    avatar: "/testimonials/avatars/Bokinsha.jpg",
    href: "https://x.com/Bokinsha/status/2001329213811687514",
  },
  {
    id: "2001528435022454955",
    name: "Manoj",
    handle: "the_manoz",
    quote:
      "Loved the design & all — how did you create that logo, man? It's so slick.",
    avatar: "/testimonials/avatars/the_manoz.jpg",
    href: "https://x.com/the_manoz/status/2001528435022454955",
  },
  {
    id: "2001271103902331281",
    name: "Nil",
    handle: "arcticnilesh",
    quote: "Awesome work man, you are cracked.",
    avatar: "/testimonials/avatars/arcticnilesh.jpg",
    href: "https://x.com/arcticnilesh/status/2001271103902331281",
  },
  {
    id: "2001355429151150190",
    name: "CG",
    handle: "cgtwts",
    quote: "Wow, this is good.",
    avatar: "/testimonials/avatars/cgtwts.jpg",
    href: "https://x.com/cgtwts/status/2001355429151150190",
  },
  {
    id: "2001350538244604169",
    name: "Kiran",
    handle: "keranbyge",
    quote:
      "This actually solves a real open-source pain. Discovering the right repos and tracking PRs in one place is huge.",
    avatar: "/testimonials/avatars/keranbyge.jpg",
    href: "https://x.com/keranbyge/status/2001350538244604169",
  },
  {
    id: "2001292900919873575",
    name: "Defi",
    handle: "Defiparot_01",
    quote: "Thanks for this bro, really going to help me.",
    avatar: "/testimonials/avatars/Defiparot_01.jpg",
    href: "https://x.com/Defiparot_01/status/2001292900919873575",
  },
  {
    id: "2001689719760130224",
    name: "Vishnu",
    handle: "itsvishhh",
    quote: "Crazy stuff Manish bro 🔥",
    avatar: "/testimonials/avatars/itsvishhh.jpg",
    href: "https://x.com/itsvishhh/status/2001689719760130224",
  },
  {
    id: "2001269374527914108",
    name: "Parth",
    handle: "paarthhhhhh_",
    quote: "This is something I needed. Thanks.",
    avatar: "/testimonials/avatars/paarthhhhhh_.jpg",
    href: "https://x.com/paarthhhhhh_/status/2001269374527914108",
  },
  {
    id: "2001586722539491416",
    name: "Piyush",
    handle: "__Piyushrathore",
    quote: "Bro superb product, super helpful.",
    avatar: "/testimonials/avatars/__Piyushrathore.jpg",
    href: "https://x.com/__Piyushrathore/status/2001586722539491416",
  },
  {
    id: "2001508809798488307",
    name: "Subhan",
    handle: "SubhanHQ",
    quote: "That's great Manish.",
    avatar: "/testimonials/avatars/SubhanHQ.jpg",
    href: "https://x.com/SubhanHQ/status/2001508809798488307",
  },
  {
    id: "2001521284086444387",
    name: "Aditya",
    handle: "adityawaslost",
    quote: "Good good — this might be something I was looking for.",
    avatar: "/testimonials/avatars/adityawaslost.jpg",
    href: "https://x.com/adityawaslost/status/2001521284086444387",
  },
  {
    id: "2081308156043710920",
    name: "Karan",
    handle: "karankendre",
    quote: "pretty cool",
    avatar: "/testimonials/avatars/karankendre.jpg",
    href: "https://x.com/karankendre/status/2081308156043710920",
  },
  {
    id: "2081302153835020369",
    name: "Shreyansh",
    handle: "shreyanshmalviy",
    quote: "That's great",
    avatar: "/testimonials/avatars/shreyanshmalviy.jpg",
    href: "https://x.com/shreyanshmalviy/status/2081302153835020369",
  },
  {
    id: "2081298713293865123",
    name: "Sudhanshu",
    handle: "yadavji_codes",
    quote: "Gg brother...keep building",
    avatar: "/testimonials/avatars/yadavji_codes.jpg",
    href: "https://x.com/yadavji_codes/status/2081298713293865123",
  },
  {
    id: "2081262137675333660",
    name: "CodingNoobie",
    handle: "CodingNoobie",
    quote: "Keep cooking my GOAT",
    avatar: "/testimonials/avatars/CodingNoobie.jpg",
    href: "https://x.com/CodingNoobie/status/2081262137675333660",
  },
  {
    id: "2081262466655571971",
    name: "Aditya",
    handle: "Aditya_181105",
    quote: "Looks great, keep pushing",
    avatar: "/testimonials/avatars/Aditya_181105.jpg",
    href: "https://x.com/Aditya_181105/status/2081262466655571971",
  },
  {
    id: "2081274259750748445",
    name: "Ray",
    handle: "ravikiran_dev7",
    quote: "This looks amazing bro 🔥",
    avatar: "/testimonials/avatars/ravikiran_dev7.jpg",
    href: "https://x.com/ravikiran_dev7/status/2081274259750748445",
  },
  {
    id: "2081261939125338279",
    name: "Aman",
    handle: "CodeWithAmann",
    quote: "looks amazing, keep going bro",
    avatar: "/testimonials/avatars/CodeWithAmann.jpg",
    href: "https://x.com/CodeWithAmann/status/2081261939125338279",
  },
  {
    id: "2081315385597473075",
    name: "sumit",
    handle: "sumitdotme",
    quote:
      "This is super cool, I've explored and learned about Open source from Ossium",
    avatar: "/testimonials/avatars/sumitdotme.jpg",
    href: "https://x.com/sumitdotme/status/2081315385597473075",
  },
  {
    id: "2081305365317296559",
    name: "Smit",
    handle: "0xSumit_",
    quote:
      "Thanks, Ossium! Finding open-source repositories for contributions has never been easier. Really appreciate this!",
    avatar: "/testimonials/avatars/0xSumit_.jpg",
    href: "https://x.com/0xSumit_/status/2081305365317296559",
  },
];

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="currentColor"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
    </svg>
  );
}

export default function Testimonials() {
  const [active, setActive] = useState(0);
  const total = testimonials.length;

  // Three visible columns + three highlighted PFPs
  const colIndices = [
    (active - 1 + total) % total,
    active,
    (active + 1) % total,
  ];
  const highlighted = new Set(colIndices);

  const goTo = useCallback(
    (index: number) => {
      const next = ((index % total) + total) % total;
      setActive(next);
    },
    [total],
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      goTo(active + 1);
    }, AUTO_MS);
    return () => window.clearTimeout(id);
  }, [active, goTo]);

  return (
    <section
      id="testimonials"
      className="relative w-full bg-transparent text-[#E5E5E5] overflow-hidden"
      aria-labelledby="testimonials-heading"
    >
      <Container className={`relative ${SECTION_Y}`}>
        <div className="flex flex-col items-center text-center mb-8 sm:mb-10">
          <SectionHeading label="Testimonials" />
          <h2
            id="testimonials-heading"
            className="text-balance text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight leading-[1.15] max-w-3xl text-white"
            style={{ textWrap: "balance" }}
          >
            What builders are saying
          </h2>
          <p className="mt-3 text-sm text-neutral-500 max-w-md font-normal">
            Real feedback from Real &lt;Developers /&gt; on Ossium
          </p>
        </div>

        {/* Facepile — highlight the 3 people currently in the columns */}
        <div className="relative flex w-full justify-center px-2 mb-6 sm:mb-8">
          <ul
            className="relative z-10 flex flex-row flex-wrap items-center justify-center pl-1.5"
            role="tablist"
            aria-label="Community testimonials"
          >
            {testimonials.map((t, i) => {
              const isOn = highlighted.has(i);
              const isCenter = i === active;

              return (
                <li
                  key={t.id}
                  className="relative -ml-1.5 sm:-ml-2"
                  style={{ zIndex: isOn ? (isCenter ? 40 : 30) : 10 + (i % 20) }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isOn}
                    aria-controls="testimonial-panel"
                    id={`testimonial-tab-${t.id}`}
                    onClick={() => goTo(i)}
                    title={`${t.name} (@${t.handle})`}
                    className={[
                      "relative block size-7 sm:size-8 rounded-full",
                      "border-2 border-[#0E0F10] bg-[#181819]",
                      "transition-[box-shadow,transform,opacity] duration-200 ease-out",
                      "hover:z-50 hover:scale-110 hover:shadow-md hover:shadow-black/40",
                      "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]",
                      isOn
                        ? isCenter
                          ? "z-40 scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#0E0F10] opacity-100"
                          : "z-30 scale-105 ring-1 ring-white/50 ring-offset-1 ring-offset-[#0E0F10] opacity-100"
                        : "opacity-45 hover:opacity-90",
                    ].join(" ")}
                  >
                    <span className="relative block size-full overflow-hidden rounded-full">
                      <Image
                        src={t.avatar}
                        alt=""
                        width={36}
                        height={36}
                        className="size-full object-cover"
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/*
          Dashed frame with corner pluses — transparent fill.
          3 equal columns; vertical dashed dividers inset (not touching outer edges).
        */}
        <DashedFrame>
          <div
            id="testimonial-panel"
            role="tabpanel"
            aria-labelledby={`testimonial-tab-${testimonials[active].id}`}
            className="grid grid-cols-1 md:grid-cols-3 md:items-stretch"
          >
            {colIndices.map((idx, col) => {
              const t = testimonials[idx];
              const isCenter = col === 1;

              return (
                <article
                  key={`${t.id}-col-${col}`}
                  className={[
                    "relative flex flex-col items-start text-left",
                    "px-8 sm:px-10 md:px-11 py-5 sm:py-6",
                    // Fixed height so long quotes never reflow the page
                    "min-h-[10.5rem] h-[10.5rem] sm:min-h-[11.25rem] sm:h-[11.25rem] md:min-h-[11.75rem] md:h-[11.75rem]",
                  ].join(" ")}
                >
                  {col > 0 ? (
                    <>
                      <DashedEdge side="top" className="md:hidden" />
                      <ColumnDivider />
                    </>
                  ) : null}

                  {/* PFP left · name / username right — vertically center-aligned */}
                  <div className="mb-2.5 flex w-full shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => goTo(idx)}
                      className={[
                        "size-9 sm:size-10 shrink-0 overflow-hidden rounded-full",
                        "ring-1 ring-white/25 opacity-70",
                        "transition-[opacity,transform] hover:opacity-100 hover:scale-105",
                        isCenter ? "opacity-100 ring-white/40" : "",
                      ].join(" ")}
                      title={`Show ${t.name}`}
                    >
                      <Image
                        src={t.avatar}
                        alt=""
                        width={40}
                        height={40}
                        className="size-full object-cover"
                      />
                    </button>

                    <div className="min-w-0 flex flex-col justify-center gap-0.5">
                      <a
                        href={t.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base sm:text-[17px] font-semibold leading-snug text-white hover:text-white/90 transition-colors truncate"
                      >
                        {t.name}
                      </a>
                      <a
                        href={t.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] sm:text-[13px] font-normal text-neutral-500 hover:text-neutral-300 transition-colors truncate"
                      >
                        <XIcon className="h-2.5 w-2.5 shrink-0 opacity-70" />
                        <span className="truncate">@{t.handle}</span>
                      </a>
                    </div>
                  </div>

                  <p
                    className={[
                      "text-sm font-normal leading-relaxed flex-1 min-h-0 overflow-hidden w-full",
                      "line-clamp-3",
                      isCenter ? "text-neutral-300" : "text-neutral-500",
                    ].join(" ")}
                  >
                    <a
                      href={t.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-neutral-200 transition-colors"
                      title={t.quote}
                      onClick={(e) => {
                        if (!isCenter) {
                          e.preventDefault();
                          goTo(idx);
                        }
                      }}
                    >
                      “{t.quote}”
                    </a>
                  </p>
                </article>
              );
            })}
          </div>
        </DashedFrame>
      </Container>
    </section>
  );
}
