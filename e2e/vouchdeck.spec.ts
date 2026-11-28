import { expect, test } from "@playwright/test";

test("Builder, Thai tax calculation, 3D Flip, Client Portal approval stamp, and Dashboard flow", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "VouchDeck" })).toBeVisible();

  // Verify initial Web Dev 45,000 preset (VAT 3,150, WHT 1,350, Net 46,800)
  await expect(page.getByTestId("tax-net-payable")).toContainText("46,800.00");

  // Click WordPress 25,000 preset (VAT 1,750, WHT 750, Net 26,000)
  await page.getByRole("button", { name: "WordPress · ฿25,000" }).click();
  await expect(page.getByTestId("tax-net-payable")).toContainText("26,000.00");

  // 3D Flip to QR / Back
  await page.getByRole("button", { name: "Flip to QR / Back" }).click();
  await expect(page.getByText("Thai QR PromptPay · ชำระเงิน")).toBeVisible();

  // Send to Client Portal
  await page.getByRole("button", { name: "Send to Client Portal" }).click();
  await page.waitForURL(/\/portal\//);
  await expect(page.getByRole("button", { name: "Approve Quote" })).toBeVisible();

  // Approve Quote -> 3D Stamp Slam
  await page.getByRole("button", { name: "Approve Quote" }).click();
  await expect(page.getByTestId("approval-stamp")).toContainText("APPROVED");

  // Navigate to Dashboard
  await page.getByRole("link", { name: "3. Dashboard" }).click();
  await page.waitForURL(/\/dashboard/);
  await expect(page.getByTestId("storage-mode-badge")).toContainText(
    "LocalStorage Demo Mode"
  );
  await expect(page.getByText("Ledger Dashboard")).toBeVisible();
});
