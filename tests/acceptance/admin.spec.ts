import { expect, test, type Page } from "@playwright/test";
import {
  expectNoHorizontalOverflow,
  expectReservationState,
  openGlobalSearch,
  openPropertySwitcher,
  reservationByCode,
  screenshot,
  snapshot,
  watchConsole,
} from "./helpers";

async function inspect(page: Page, code: string) {
  const row = page.getByRole("row", { name: new RegExp(code) });
  if (!(await row.isVisible())) {
    await page.getByRole("searchbox").first().fill(code);
  }
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Inspect" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

function monthName(offset: number): string {
  const manilaNow = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" }),
  );
  manilaNow.setDate(1);
  manilaNow.setMonth(manilaNow.getMonth() + offset);
  return new Intl.DateTimeFormat("en-PH", {
    month: "long",
    year: "numeric",
  }).format(manilaNow);
}

test.describe("administrator workspace", () => {
  test("dashboard renders metrics, chart, arrivals and a scoped operations queue", async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: "Operations overview" }),
    ).toBeVisible();
    await expect(page.getByText("Today's arrivals")).toBeVisible();
    await expect(page.getByRole("application")).toBeVisible();
    await expect(page.getByRole("tab", { name: /Arrivals/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      page.getByRole("heading", { name: "Operational trend" }),
    ).toBeVisible();
    await screenshot(page, `dashboard-${test.info().project.name}`);

    const queueRows = page.getByRole("table").first().getByRole("row");
    await expect(queueRows).toHaveCount(7); // header + 6

    await (await openPropertySwitcher(page)).click();
    await page.getByRole("menuitem", { name: "The Fern Residences" }).click();
    await expect
      .poll(async () =>
        page.getByRole("table").first().getByRole("row").count(),
      )
      .toBe(7); // header + 6 BGC bookings
    await expect(
      page.getByRole("button", { name: "The Fern Residences" }),
    ).toBeVisible();
    await screenshot(
      page,
      `dashboard-property-scoped-${test.info().project.name}`,
    );
    expect(errors).toEqual([]);
  });

  test("reservations search, filters, deep links, guest-link copy and cancellation", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const errors = watchConsole(page);
    await page.goto("/reservations");
    await expect(
      page.getByRole("heading", { name: "Reservations" }),
    ).toBeVisible();
    await page
      .getByRole("searchbox", { name: "Search reservations" })
      .fill("Amara");
    await expect(page.getByRole("row", { name: /MTL-48291/ })).toBeVisible();
    await expect(page.getByRole("row", { name: /MTL-48292/ })).toHaveCount(0);
    await page.getByRole("searchbox", { name: "Search reservations" }).fill("");
    await screenshot(page, `reservations-${test.info().project.name}`);

    await inspect(page, "MTL-48292");
    await page.getByRole("button", { name: "Copy guest link" }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain("/check-in/mv-b82f0d19a7c4");
    await page.getByRole("button", { name: "Cancel booking" }).click();
    await expect(
      page.getByRole("heading", { name: "Cancel this reservation?" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Keep booking" }).click();
    await expectReservationState(page, "MTL-48292", {
      operationalStatus: "ready_for_arrival",
    });

    await page.getByRole("button", { name: "Cancel booking" }).click();
    await page.getByRole("button", { name: "Cancel booking" }).last().click();
    await expectReservationState(page, "MTL-48292", {
      bookingStatus: "cancelled",
      operationalStatus: "cancelled",
      accessReleasedAt: null,
    });
    expect(errors).toEqual([]);
  });

  test("guest verification uses persisted staff changes", async ({ page }) => {
    await page.goto("/reservations");
    await inspect(page, "MTL-48291");
    await page.getByRole("button", { name: "Cancel booking" }).click();
    await page.getByRole("button", { name: "Cancel booking" }).last().click();
    await expectReservationState(page, "MTL-48291", {
      operationalStatus: "cancelled",
    });

    await page.goto("/check-in/mv-7c4a91e38b2d");
    await expect(
      page.getByRole("heading", { name: "This check-in link is not valid" }),
    ).toBeVisible();
  });

  test("staff check-in lifecycle keeps registration and arrival separate", async ({
    page,
  }) => {
    await page.goto("/admin/check-in");
    await inspect(page, "MTL-48291");
    await expect(
      page.getByRole("button", { name: "Mark under review" }),
    ).toBeVisible();
    await screenshot(page, `checkin-drawer-${test.info().project.name}`);
    await page.getByRole("button", { name: "Mark under review" }).click();
    await expectReservationState(page, "MTL-48291", {
      registrationStatus: "under_review",
      operationalStatus: "under_review",
    });

    await expect(
      page.getByRole("button", { name: "Approve identification" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Approve identification" }).click();
    await expectReservationState(page, "MTL-48291", {
      registrationStatus: "approved",
      operationalStatus: "under_review",
    });

    await expect(
      page.getByRole("button", { name: "Release access" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Release access" }).click();
    await expectReservationState(page, "MTL-48291", {
      registrationStatus: "approved",
      operationalStatus: "ready_for_arrival",
    });
    const approved = (await snapshot(page)).reservations.find(
      (item) => item.code === "MTL-48291",
    );
    expect(approved?.accessReleasedAt).toBeTruthy();

    await page.getByRole("button", { name: "Confirm arrival" }).click();
    await expectReservationState(page, "MTL-48291", {
      operationalStatus: "checked_in",
      registrationStatus: "approved",
    });
    const state = await snapshot(page);
    expect(
      (state.checkIns as Array<{ reservationId: string }>).filter(
        (record) => record.reservationId === "res-2401",
      ),
    ).toHaveLength(1);

    await page.goto("/check-in/mv-7c4a91e38b2d");
    await expect(page.getByText("Unlocked")).toBeVisible();
  });

  test("staff can return a registration with a note for the guest", async ({
    page,
  }) => {
    await page.goto("/admin/check-in");
    await inspect(page, "MTL-48299");
    await page.getByRole("button", { name: "Mark under review" }).click();
    await page.getByRole("button", { name: "Request changes" }).click();
    await page
      .getByLabel("Note for the guest")
      .fill("Please upload a clearer photo of your government ID.");
    await page.getByRole("button", { name: "Send to guest" }).click();
    await expectReservationState(page, "MTL-48299", {
      registrationStatus: "in_progress",
      operationalStatus: "in_progress",
    });

    await page.goto("/check-in/mv-91b7e4c26a05");
    await expect(
      page.getByText("Staff requested changes.", { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText("Please upload a clearer photo", { exact: false }),
    ).toBeVisible();
  });

  test("staff approval shows property release conditions and stays manual", async ({
    page,
  }) => {
    await page.goto("/admin/check-in");
    await inspect(page, "MTL-48305"); // Pine Terrace, +3 days, 24h window
    await expect(
      page.getByText(/Access releases 24 hours before arrival/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Mark under review" }).click();
    await page.getByRole("button", { name: "Approve identification" }).click();
    const release = page.getByRole("button", { name: "Release access" });
    await expect(release).toBeVisible();
    await expect(release).toBeDisabled();
    const before = await reservationByCode(page, "MTL-48305");
    expect(before.accessReleasedAt).toBeFalsy();
  });

  test("staff check-out completes once and prevents duplicates", async ({
    page,
  }) => {
    await page.goto("/admin/check-out");
    await expect(
      page.getByRole("heading", { name: "Check-out desk" }),
    ).toBeVisible();
    await inspect(page, "MTL-48297");
    await screenshot(page, `checkout-desk-${test.info().project.name}`);
    await page.getByRole("button", { name: "Complete check-out" }).click();
    await expectReservationState(page, "MTL-48297", {
      operationalStatus: "checked_out",
    });
    await expect(
      page.getByRole("button", { name: "Complete check-out" }),
    ).toHaveCount(0);
  });

  test("calendar navigates months, selects a date and reports room overlap", async ({
    page,
  }) => {
    await page.goto("/calendar");
    await expect(
      page.getByRole("heading", { name: new RegExp(monthName(0)) }),
    ).toBeVisible();
    await expect(
      page.getByText(/MTL-48291 and MTL-48307 overlap/),
    ).toBeVisible();
    await screenshot(page, `calendar-${test.info().project.name}`);
    await page.getByRole("button", { name: "Next month" }).click();
    await expect(
      page.getByRole("heading", { name: new RegExp(monthName(1)) }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Today" }).click();
    await expect(
      page.getByRole("heading", { name: new RegExp(monthName(0)) }),
    ).toBeVisible();
    await page.getByRole("button", { name: /^29\b/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
  });

  test("settings validate, persist preferences, and never auto-release access", async ({
    page,
  }) => {
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    const email = page.getByLabel("Support email*");
    await email.fill("invalid");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Enter a valid support email.")).toBeVisible();
    await email.fill("support@example.com");

    const autoRelease = page.getByRole("switch", {
      name: /Auto-release access/,
    });
    await expect(autoRelease).toHaveAttribute("aria-checked", "false");
    await page.getByText("Auto-release access", { exact: true }).click();
    await expect(autoRelease).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Support email*")).toHaveValue(
      "support@example.com",
    );
    await expect(
      page.getByRole("switch", { name: /Auto-release access/ }),
    ).toHaveAttribute("aria-checked", "true");

    // The saved preference must not release access without staff approval.
    await page.goto("/admin/check-in");
    await inspect(page, "MTL-48305");
    await expect(
      page.getByRole("button", { name: "Mark under review" }),
    ).toBeVisible();
    expect(
      (await reservationByCode(page, "MTL-48305")).accessReleasedAt,
    ).toBeFalsy();

    await page.goto("/settings");
    await page.getByRole("button", { name: "Restore all demo data" }).click();
    await expect(
      page.getByRole("heading", { name: "Restore demo data?" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByLabel("Support email*")).toHaveValue(
      "support@example.com",
    );
    await page.getByRole("button", { name: "Restore all demo data" }).click();
    await page.getByRole("button", { name: "Restore data" }).click();
    await expect(page.getByText("Demo data restored")).toBeVisible();
    await expect(page.getByLabel("Support email*")).toHaveValue(
      "stay@movietelle.example",
    );
    expect((await snapshot(page)).settings.autoReleaseAccess).toBe(false);
    await screenshot(page, `settings-${test.info().project.name}`);
  });

  test("global search opens the matching guest profile", async ({ page }) => {
    await page.goto("/dashboard");
    await (await openGlobalSearch(page)).click();
    await page.getByRole("searchbox", { name: "Search query" }).fill("Amara");
    await page
      .getByRole("button", { name: /amara\.santos@example\.com/ })
      .click();
    await expect(page).toHaveURL(/guests\?guest=guest-amara/);
    await expect(
      page.getByRole("dialog", { name: "Guest profile" }),
    ).toBeVisible();
  });
});
