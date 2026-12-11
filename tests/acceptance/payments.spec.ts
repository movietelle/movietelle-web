import { expect, test, type Page } from "@playwright/test";
import {
  expectReservationState,
  openPropertySwitcher,
  paymentByReference,
  screenshot,
  watchConsole,
} from "./helpers";

async function openUpdateMenu(page: Page, reference: string) {
  const row = page.getByRole("row", { name: new RegExp(reference) });
  if (!(await row.isVisible())) {
    await page
      .getByRole("searchbox", { name: "Search payments" })
      .fill(reference);
  }
  await row.getByRole("button", { name: "Update" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
}

test.describe("payments ledger", () => {
  test("lists, filters and searches payment records", async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto("/payments");
    await expect(page.getByRole("heading", { name: "Payments" })).toBeVisible();
    await expect(page.getByText("16 shown")).toBeVisible();
    await screenshot(page, `payments-${test.info().project.name}`);

    await page
      .getByRole("combobox", { name: "Filter payments by status" })
      .selectOption("partial");
    await expect(page.getByText("2 shown")).toBeVisible();
    await page
      .getByRole("combobox", { name: "Filter payments by status" })
      .selectOption("all");
    await page
      .getByRole("combobox", { name: "Filter payments by method" })
      .selectOption("GCash");
    await expect(page.getByText("4 shown")).toBeVisible();
    await page
      .getByRole("combobox", { name: "Filter payments by method" })
      .selectOption("all");
    await page.getByRole("searchbox", { name: "Search payments" }).fill("Yuki");
    await expect(page.getByText("1 shown")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("marking a partial payment paid collects the full reservation total", async ({
    page,
  }) => {
    await page.goto("/payments");
    await expect(page.getByText("₱187,100")).toBeVisible();
    await openUpdateMenu(page, "PAY-24002"); // MTL-48293: 20,800 total / 15,600 partial / 5,200 balance
    await page.getByRole("menuitem", { name: "Mark paid" }).click();
    await expectReservationState(page, "MTL-48293", {
      paymentStatus: "paid",
      balance: 0,
    });
    const payment = await paymentByReference(page, "PAY-24002");
    expect(payment.amount).toBe(20800);
    await expect(page.getByText("₱207,900")).toBeVisible(); // paid payments only: +20,800 once cleared
    await page.reload();
    await expectReservationState(page, "MTL-48293", {
      paymentStatus: "paid",
      balance: 0,
    });
  });

  test("marking a paid payment partial keeps the balance tied to its recorded amount", async ({
    page,
  }) => {
    await page.goto("/payments");
    await openUpdateMenu(page, "PAY-24000"); // MTL-48291: 17,400 paid
    await page.getByRole("menuitem", { name: "Mark partial" }).click();
    await expectReservationState(page, "MTL-48291", {
      paymentStatus: "partial",
      balance: 0,
    });
    await expect(page.getByRole("row", { name: /PAY-24000/ })).toContainText(
      "Partial",
    );
  });

  test("refunding a payment restores the reservation balance and blocks access release", async ({
    page,
  }) => {
    await page.goto("/payments");
    await openUpdateMenu(page, "PAY-24013"); // MTL-48305: 11,700 paid, Pine Terrace
    await page.getByRole("menuitem", { name: "Record refund" }).click();
    await expectReservationState(page, "MTL-48305", {
      paymentStatus: "refunded",
      balance: 11700,
    });
    const payment = await paymentByReference(page, "PAY-24013");
    expect(payment.refundedAmount).toBe(11700);
    await expect(page.getByText("₱11,700").first()).toBeVisible();

    await page.goto("/admin/check-in");
    await page
      .getByRole("searchbox", { name: "Search check-in queue" })
      .fill("MTL-48305");
    const row = page.getByRole("row", { name: /MTL-48305/ });
    await row.getByRole("button", { name: "Inspect" }).click();
    await expect(page.getByText(/Payment must be cleared/)).toBeVisible();
    const markReview = page.getByRole("button", { name: "Mark under review" });
    if (await markReview.isVisible()) {
      await markReview.click();
    }
    await page.getByRole("button", { name: "Approve identification" }).click();
    await expect(
      page.getByRole("button", { name: "Release access" }),
    ).toBeDisabled();
  });

  test("edit dialog rejects invalid amounts and persists valid changes", async ({
    page,
  }) => {
    await page.goto("/payments");
    await page
      .getByRole("row", { name: /PAY-24002/ })
      .getByRole("button", { name: "Edit" })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Edit payment" }),
    ).toBeVisible();
    await screenshot(page, `payment-edit-dialog-${test.info().project.name}`);

    await page.getByLabel("Amount (PHP)").fill("-1");
    await page.getByRole("button", { name: "Save payment" }).click();
    await expect(page.getByText("Amount cannot be negative.")).toBeVisible();

    await page.getByLabel("Amount (PHP)").fill("20000");
    await page.getByLabel("Refunded amount").fill("21000");
    await page.getByRole("button", { name: "Save payment" }).click();
    await expect(
      page.getByText("Refund cannot exceed the payment amount."),
    ).toBeVisible();

    await page.getByLabel("Amount (PHP)").fill("20000");
    await page.getByLabel("Refunded amount").fill("0");
    await page.getByLabel("Status*", { exact: true }).selectOption("partial");
    await page.getByRole("button", { name: "Save payment" }).click();
    await expect(
      page.getByRole("dialog", { name: "Edit payment" }),
    ).toHaveCount(0);
    await expectReservationState(page, "MTL-48293", {
      paymentStatus: "partial",
      balance: 800,
    });
  });

  test("property switching scopes the ledger", async ({ page }) => {
    await page.goto("/payments");
    await (await openPropertySwitcher(page)).click();
    await page.getByRole("menuitem", { name: "The Fern Residences" }).click();
    await expect(page.getByText("6 shown")).toBeVisible();
    await expect(page.getByRole("row", { name: /PAY-24002/ })).toHaveCount(0);
  });
});
