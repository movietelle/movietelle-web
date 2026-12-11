import type { Metadata } from "next";
import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { BookingLookupForm } from "@/components/guest/booking-lookup-form";
import { GuestLinkList } from "@/components/guest/guest-link-list";
import { GuestContainer } from "@/components/layout/guest/guest-container";
import { GuestPageHeading } from "@/components/layout/guest/guest-page-heading";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DEMO_CHECK_OUT_BOOKINGS } from "@/lib/demo-bookings";

export const metadata: Metadata = {
  title: "Guest check-out",
};

export default function CheckOutStartPage() {
  return (
    <GuestContainer width="compact" className="py-10 sm:py-16">
      <GuestPageHeading
        eyebrow="Self check-out"
        title="Check out in a couple of minutes."
        description="Find your booking, confirm your departure, and let the team know everything is in order."
      />

      <div className="mx-auto grid max-w-3xl gap-5 md:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-6 sm:p-7">
          <div className="flex items-center gap-2 text-primary">
            <LogOut className="size-4" aria-hidden />
            <h2 className="text-sm font-semibold">Find your booking</h2>
          </div>
          <p className="mt-2 text-xs leading-5 text-muted">
            Use the same booking reference and email you used for check-in.
          </p>
          <div className="mt-6">
            <BookingLookupForm redirectBase="/check-out" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="size-4" aria-hidden />
            <h2 className="text-sm font-semibold">Demo departures</h2>
          </div>
          <p className="mt-2 text-xs leading-5 text-muted">
            These prototype links simulate a guest who has already checked in.
          </p>
          <div className="mt-4">
            <GuestLinkList
              items={DEMO_CHECK_OUT_BOOKINGS.map((item) => ({
                id: item.token,
                code: item.code,
                name: item.guestName,
                href: `/check-out/${item.token}`,
              }))}
              emptyMessage="No demo departures available right now."
            />
          </div>
          <Link
            href="/check-in"
            className={buttonStyles({ size: "sm", className: "mt-5 text-xs" })}
          >
            Back to check-in
          </Link>
        </Card>
      </div>
    </GuestContainer>
  );
}
