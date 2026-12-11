import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CircleCheck,
  ConciergeBell,
  KeyRound,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BookingSearchForm } from "@/components/public/booking-search-form";
import { FeaturedProperties } from "@/components/public/featured-properties";
import { PublicContainer } from "@/components/layout/public/public-container";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,#e6ebe1_0,transparent_42%),radial-gradient(circle_at_90%_80%,#efe7d8_0,transparent_45%)]" />
        <PublicContainer
          padding={false}
          className="relative grid gap-10 pt-14 pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pt-20 lg:pb-24"
        >
          <div>
            <Badge tone="primary" className="mb-5">
              <Sparkles className="size-3" aria-hidden />
              Direct booking · Philippine stays
            </Badge>
            <h1 className="text-balance max-w-2xl text-4xl font-semibold tracking-[-0.045em] text-ink sm:text-5xl lg:text-6xl">
              Rooms worth slowing down for.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted">
              Book directly with the team that cares for each property. Choose
              your dates, compare room types, and get an instant confirmation —
              no account required.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/properties"
                className={buttonStyles({ variant: "primary", size: "lg" })}
              >
                Explore properties <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/search" className={buttonStyles({ size: "lg" })}>
                <CalendarCheck className="size-4" aria-hidden />
                Check availability
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
              <li className="flex items-center gap-1.5">
                <CircleCheck className="size-3.5 text-success" aria-hidden />
                Instant confirmation
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-success" aria-hidden />
                Secure guest portal
              </li>
              <li className="flex items-center gap-1.5">
                <KeyRound className="size-3.5 text-success" aria-hidden />
                Self check-in
              </li>
            </ul>
          </div>

          <div className="lg:pl-6">
            <BookingSearchForm variant="hero" />
            <div className="mt-4 flex items-center gap-3 rounded-card border border-line bg-surface/70 px-4 py-3 text-xs text-muted">
              <ConciergeBell
                className="size-4 shrink-0 text-primary"
                aria-hidden
              />
              <p>
                Best rates when you book direct. Pay in full or choose a deposit
                at checkout.
              </p>
            </div>
          </div>
        </PublicContainer>
      </section>

      <FeaturedProperties />

      <section
        id="why-book-direct"
        className="border-y border-line bg-surface/60"
      >
        <PublicContainer
          padding={false}
          className="grid gap-8 py-16 lg:grid-cols-[0.85fr_1.15fr]"
        >
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">
              Why book direct
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">
              A simpler way to arrive
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted">
              One booking, one confirmation, and a guest portal that stays with
              you from reservation to check-out.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: CalendarCheck,
                title: "Real-time availability",
                text: "See the room types that can actually accommodate your dates and party.",
              },
              {
                icon: CircleCheck,
                title: "Instant confirmation",
                text: "A booking reference and guest portal link are created the moment payment succeeds.",
              },
              {
                icon: KeyRound,
                title: "Self check-in",
                text: "Complete your pre-arrival details, then follow the property's arrival instructions.",
              },
              {
                icon: MapPin,
                title: "Local people",
                text: "Your confirmation includes the property manager's contact details.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-card border border-line bg-surface p-5 shadow-subtle"
                >
                  <Icon className="size-4 text-primary" aria-hidden />
                  <p className="mt-3 text-sm font-semibold text-ink">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-6 text-muted">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </PublicContainer>
      </section>

      <section>
        <PublicContainer padding={false} className="py-16">
          <div className="overflow-hidden rounded-card bg-primary px-6 py-10 text-white sm:px-10 sm:py-12">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-white/55 uppercase">
                  Ready when you are
                </p>
                <h2 className="mt-2 max-w-xl text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                  Find your dates. We&apos;ll take care of the rest.
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-6 text-white/70">
                  Compare room types across the collection and book in a few
                  minutes. Full payment and deposit options are available.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/search"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "lg",
                  })}
                >
                  Check availability
                </Link>
                <Link
                  href="/check-in"
                  className="inline-flex h-11 items-center justify-center rounded-control border border-white/30 px-5 text-sm font-medium text-white transition-colors hover:bg-white/10"
                >
                  I have a booking
                </Link>
              </div>
            </div>
          </div>
        </PublicContainer>
      </section>
    </>
  );
}
