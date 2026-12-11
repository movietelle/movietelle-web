import { expect, test, type Page } from "@playwright/test";
import {
  expectNoHorizontalOverflow,
  screenshot,
  expireNewestBookingHold,
  snapshot,
  watchConsole,
} from "./helpers";

function dateFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const CHECK_IN = dateFromNow(45);
const CHECK_OUT = dateFromNow(48);
const GUEST = {
  name: "Mara Villanueva",
  email: "mara.villanueva@example.com",
  phone: "+63 917 555 0142",
  address: "18 Mabini Street, Poblacion",
  city: "Makati",
  country: "Philippines",
};

function searchUrl(property = "the-fern-residences"): string {
  const params = new URLSearchParams({
    property,
    checkIn: CHECK_IN,
    checkOut: CHECK_OUT,
    adults: "2",
    children: "0",
  });
  return `/search?${params.toString()}`;
}

function reservationForGuest(
  data: Record<string, unknown>,
  email: string,
): Record<string, unknown> | undefined {
  const guests = data.guests as
    | Array<Record<string, unknown> & { email: string }>
    | undefined;
  const guest = guests?.find((item) => item.email === email);
  return (
    data.reservations as Array<Record<string, unknown>> | undefined
  )?.find((item) => item.guestId === guest?.id);
}

async function fillGuestDetails(page: Page) {
  await page.getByLabel("Full name*").fill(GUEST.name);
  await page.getByLabel("Email address*").fill(GUEST.email);
  await page.getByLabel("Mobile number*").fill(GUEST.phone);
  await page.getByLabel("Street address*").fill(GUEST.address);
  await page.getByLabel("City / municipality*").fill(GUEST.city);
  await page.getByLabel("Country*").fill(GUEST.country);
  await page
    .getByLabel("Additional guest names")
    .fill("Jamie Villanueva\nAlex Villanueva");
  await page
    .getByLabel("Special requests")
    .fill("Please prepare the sofa bed for the third guest.");
}

async function reserveFirstRoom(page: Page) {
  await page.goto(searchUrl());
  await expect(
    page.getByRole("heading", { name: "Rooms for your dates" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Reserve" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Complete your booking" }),
  ).toBeVisible();
  await fillGuestDetails(page);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByText(/remaining/)).toBeVisible();
}

test.describe("public booking website", () => {
  test("browses the collection and property details", async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Rooms worth slowing down for." }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Book a stay" }).first(),
    ).toBeVisible();
    await screenshot(page, `public-home-${test.info().project.name}`);
    await expectNoHorizontalOverflow(page);

    await page.getByRole("link", { name: "Properties", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Find your kind of stay" }),
    ).toBeVisible();
    await expect(page.getByText("4 properties")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "The Fern Residences" }).first(),
    ).toBeVisible();
    await screenshot(page, `public-properties-${test.info().project.name}`);
    await expectNoHorizontalOverflow(page);

    await page
      .getByRole("link", { name: "The Fern Residences" })
      .first()
      .click();
    await expect(
      page.getByRole("heading", { name: "The Fern Residences", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Choose your room" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Deluxe Studio" }),
    ).toBeVisible();
    await screenshot(
      page,
      `public-property-detail-${test.info().project.name}`,
    );
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("searches availability and shows priced room types", async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await page.goto("/");
    const form = page.getByRole("form", { name: "Search room availability" });
    await form.getByLabel("Where").selectOption("san-lorenzo-suites");
    await form.getByRole("button", { name: "Check availability" }).click();
    await expect(page).toHaveURL(/\/search\?/);
    await expect(
      page.getByRole("heading", { name: "Rooms for your dates" }),
    ).toBeVisible();
    await expect(page.getByText(/room types? available/)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Reserve" }).first(),
    ).toBeVisible();
    await expect(page.getByText(/deposit/).first()).toBeVisible();
    await screenshot(page, `public-search-${test.info().project.name}`);
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("date-blocked rooms are excluded from availability", async ({
    page,
  }) => {
    const params = new URLSearchParams({
      property: "pine-terrace",
      checkIn: dateFromNow(2),
      checkOut: dateFromNow(4),
      adults: "2",
      children: "0",
    });
    await page.goto(`/search?${params.toString()}`);
    await expect(
      page.getByRole("heading", { name: "Rooms for your dates" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pine Suite" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Attic Room" })).toHaveCount(
      0,
    );
  });

  test("confirms a booking only after successful simulated payment and integrates with admin", async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await reserveFirstRoom(page);
    await expect(page.getByText("GCash").first()).toBeVisible();
    await screenshot(page, `public-checkout-hold-${test.info().project.name}`);

    await page.getByRole("button", { name: /^Pay / }).click();
    await expect(page).toHaveURL(/\/booking\/confirmation\/cf-/);
    await expect(
      page.getByRole("heading", { name: "Your stay is confirmed" }),
    ).toBeVisible();
    await expect(page.getByText("Payment successful")).toBeVisible();

    const data = await snapshot(page);
    const reservation = reservationForGuest(data, GUEST.email);
    expect(reservation, "new public reservation").toBeTruthy();
    const code = reservation?.code as string;
    expect(code).toMatch(/^MTL-\d{5}$/);
    expect(reservation?.lifecycleStatus).toBe("CONFIRMED");
    expect(reservation?.paymentStatus).toBe("paid");
    expect(reservation?.balance).toBe(0);
    expect(reservation?.confirmationToken).toMatch(/^cf-/);
    expect(reservation?.pricingSnapshot).toBeTruthy();
    expect(reservation?.paymentSnapshot).toBeTruthy();
    const attempts = data.bookingAttempts as Array<Record<string, unknown>>;
    const holds = data.bookingHolds as Array<Record<string, unknown>>;
    expect(attempts[0].status).toBe("CONFIRMED");
    expect(holds[0].status).toBe("converted");
    expect(await page.getByText(code, { exact: true }).count()).toBeGreaterThan(
      0,
    );
    await screenshot(page, `public-confirmation-${test.info().project.name}`);
    await expectNoHorizontalOverflow(page);

    // The same confirmation is available from the staff reservation view.
    await page.goto("/reservations");
    await page
      .getByRole("searchbox", { name: "Search reservations" })
      .fill(code);
    const row = page.getByRole("row", { name: new RegExp(code) });
    await expect(row).toBeVisible();
    await expect(row.getByText("₱0 balance")).toBeVisible();
    await row.getByRole("button", { name: "Inspect" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Confirmed", { exact: true })).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /Confirmation/ }),
    ).toBeVisible();
    await screenshot(
      page,
      `admin-booking-integration-${test.info().project.name}`,
    );

    // Payment records and the transaction ledger are visible to staff.
    await page.goto("/payments");
    await expect(page.getByText("Payment transactions")).toBeVisible();
    await expect(
      page.getByText(/Direct booking|SIM-PAY/).first(),
    ).toBeVisible();
    await page.getByRole("searchbox", { name: "Search payments" }).fill(code);
    expect(errors).toEqual([]);
  });

  test("failed payment creates no reservation and releases the hold", async ({
    page,
  }) => {
    await reserveFirstRoom(page);
    await page.getByRole("button", { name: "Simulate decline" }).click();
    await expect(page.getByText(/Payment failed\./)).toBeVisible();
    await expect(
      page.getByText("Your room hold has expired", { exact: true }),
    ).toBeVisible();
    const data = await snapshot(page);
    expect(
      (data.guests as Array<Record<string, unknown>>).some(
        (item) => item.email === GUEST.email,
      ),
    ).toBe(false);
    const attempts = data.bookingAttempts as Array<Record<string, unknown>>;
    const holds = data.bookingHolds as Array<Record<string, unknown>>;
    const transactions = data.paymentTransactions as Array<
      Record<string, unknown>
    >;
    expect(attempts[0].status).toBe("PAYMENT_FAILED");
    expect(holds[0].status).toBe("released");
    expect(transactions[0].state).toBe("FAILED");
    await screenshot(page, `public-payment-failed-${test.info().project.name}`);
  });

  test("cancelled payment creates no reservation and releases the hold", async ({
    page,
  }) => {
    await reserveFirstRoom(page);
    await page.getByRole("button", { name: "Cancel payment" }).click();
    await expect(page.getByText(/Payment was cancelled\./)).toBeVisible();
    const data = await snapshot(page);
    expect(
      (data.guests as Array<Record<string, unknown>>).some(
        (item) => item.email === GUEST.email,
      ),
    ).toBe(false);
    const attempts = data.bookingAttempts as Array<Record<string, unknown>>;
    expect(attempts[0].status).toBe("CANCELLED");
    const transactions = data.paymentTransactions as Array<
      Record<string, unknown>
    >;
    expect(transactions[0].state).toBe("CANCELLED");
  });

  test("refreshing checkout resumes the same hold without duplicating it", async ({
    page,
  }) => {
    await reserveFirstRoom(page);
    const before = await snapshot(page);
    expect((before.bookingAttempts as unknown[]).length).toBe(1);
    expect((before.bookingHolds as unknown[]).length).toBe(1);

    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Complete your booking" }),
    ).toBeVisible();
    await expect(page.getByText(GUEST.name)).toBeVisible();
    await expect(page.getByRole("timer")).toBeVisible();
    const after = await snapshot(page);
    expect((after.bookingAttempts as unknown[]).length).toBe(1);
    expect((after.bookingHolds as unknown[]).length).toBe(1);

    await page.getByRole("button", { name: /^Pay / }).click();
    await expect(page).toHaveURL(/\/booking\/confirmation\/cf-/);
    const finalData = await snapshot(page);
    expect(
      (finalData.guests as Array<Record<string, unknown>>).filter(
        (item) => item.email === GUEST.email,
      ),
    ).toHaveLength(1);
  });

  test("expired hold cannot be paid and offers a fresh start", async ({
    page,
  }) => {
    await reserveFirstRoom(page);
    await expireNewestBookingHold(page);
    await page.reload();
    await expect(
      page.getByText("Your room hold has expired", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Hold expired", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Pay / })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Start a new booking" }),
    ).toBeVisible();
    const finalData = await snapshot(page);
    expect(
      (finalData.guests as Array<Record<string, unknown>>).some(
        (item) => item.email === GUEST.email,
      ),
    ).toBe(false);
  });
});
