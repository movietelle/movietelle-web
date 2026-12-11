import { expect, type Page } from "@playwright/test";

const API_BASE =
  process.env.MOVIETELLE_API_URL?.replace(/\/$/, "") ?? "http://localhost:3001";

export type Snapshot = {
  reservations: Array<Record<string, unknown> & { id: string; code: string }>;
  payments: Array<
    Record<string, unknown> & { id: string; amount: number; status: string }
  >;
  registrations: Array<Record<string, unknown> & { id: string }>;
  checkOuts: Array<Record<string, unknown>>;
  bookingHolds: Array<Record<string, unknown> & { id: string }>;
  bookingAttempts: Array<Record<string, unknown>>;
  guests: Array<Record<string, unknown> & { email?: string }>;
  settings: Record<string, unknown>;
  [key: string]: unknown;
};

export async function snapshot(page: Page): Promise<Snapshot> {
  const response = await page.request.get(`${API_BASE}/api/snapshot`);
  expect(
    response.ok(),
    `GET /api/snapshot failed (${response.status()}). Start the API at ${API_BASE} with ADMIN_AUTH_REQUIRED unset or false.`,
  ).toBeTruthy();
  return (await response.json()) as Snapshot;
}

export async function reservationByCode(page: Page, code: string) {
  const data = await snapshot(page);
  const found = data.reservations.find((item) => item.code === code);
  expect(found, `reservation ${code}`).toBeTruthy();
  return found as Record<string, unknown> & { id: string; code: string };
}

export async function paymentByReference(page: Page, reference: string) {
  const data = await snapshot(page);
  const found = (data.payments as Array<Record<string, unknown>>).find(
    (item) => item.reference === reference,
  );
  expect(found, `payment ${reference}`).toBeTruthy();
  return found as Record<string, unknown> & { id: string };
}

export async function expectReservationState(
  page: Page,
  code: string,
  expected: Record<string, unknown>,
) {
  await expect
    .poll(
      async () => {
        const found = (await snapshot(page)).reservations.find(
          (item) => item.code === code,
        );
        return Object.fromEntries(
          Object.keys(expected).map((key) => [key, found?.[key]]),
        );
      },
      { message: `reservation ${code} state` },
    )
    .toEqual(expected);
}

/** Opens the property switcher from either the desktop header or mobile nav. */
export async function openPropertySwitcher(page: Page) {
  const trigger = page.getByRole("button", { name: "All properties" });
  if (await trigger.isVisible()) {
    return trigger;
  }
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(trigger).toBeVisible();
  return trigger;
}

/** Opens global search from either the desktop header or mobile nav. */
export async function openGlobalSearch(page: Page) {
  const desktop = page.getByRole("button", {
    name: /Search reservations, guests/,
  });
  if (await desktop.isVisible()) {
    return desktop;
  }
  const mobile = page.getByRole("button", { name: "Search", exact: true });
  await expect(mobile).toBeVisible();
  return mobile;
}

export async function screenshot(page: Page, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `artifacts/screenshots/${name}.png`,
    fullPage: true,
    animations: "disabled",
  });
}

export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      documentWidth: doc.scrollWidth,
      viewportWidth: doc.clientWidth,
    };
  });
  expect(
    overflow.documentWidth,
    `horizontal overflow: ${overflow.documentWidth} > ${overflow.viewportWidth}`,
  ).toBeLessThanOrEqual(overflow.viewportWidth + 1);
}

/** Expire the most recent active booking hold via the acceptance test hook. */
export async function expireNewestBookingHold(page: Page) {
  const response = await page.request.post(
    `${API_BASE}/api/test/acceptance/expire-newest-hold`,
  );
  expect(response.ok()).toBeTruthy();
}
