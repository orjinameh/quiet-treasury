import { expect, test, type Page } from "@playwright/test";

async function openConsole(page: Page, path = "/") {
  await page.goto(path, { waitUntil: "networkidle" });
  // The guard check detail is only rendered after client hydration and the
  // mount effect have run; waiting for it avoids clicking before hydration.
  await expect(page.getByText(/fetch\/XHR guard (installed at startup|active)/)).toBeVisible();
}

test.describe("Quiet Treasury console", () => {
  test("rehearsal payout flow produces a digest and verified simulated event", async ({ page }) => {
    await openConsole(page);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Treasury payouts");

    await page.getByRole("button", { name: "Rehearsal mode" }).click();
    await expect(page.getByText("Rehearsal ready — simulated checks only")).toBeVisible();

    await page.getByRole("button", { name: "Generate signer" }).click();
    await page.getByRole("button", { name: /Faucet/ }).click();
    await page.getByPlaceholder("0x…").fill("0x1111111111111111111111111111111111111111");
    await page.getByRole("button", { name: "Prepare payout" }).click();
    await expect(page.getByText("Prepared transcript")).toBeVisible();
    await expect(page.locator(".digest-value")).toHaveText(/^0x[0-9a-f]{64}$/);

    await page.getByRole("button", { name: /Sign & broadcast/ }).click();
    await expect(page.locator(".result-title")).toHaveText("Rehearsal payout complete");
    await expect(page.locator(".result-box")).toContainText("Rehearsal digest match");

    await page.getByRole("tab", { name: "Attestation" }).click();
    await expect(page.getByText("Route digest (keccak256 of canonical transcript)")).toBeVisible();
    await page.getByRole("tab", { name: "Markdown" }).click();
    await expect(page.locator(".code-block-tall")).toContainText("REHEARSAL / SIMULATED RUN");
  });

  test("CSP canary fixture blocks direct RPC and disables signing", async ({ page }) => {
    await openConsole(page);
    await page.getByRole("button", { name: "Rehearsal mode" }).click();
    await expect(page.getByText("Rehearsal ready — simulated checks only")).toBeVisible();

    await page.getByRole("button", { name: "Test", exact: true }).click();
    await expect(page.getByText("Signing disabled — policy blocked")).toBeVisible();
    await expect(page.getByText(/leak event\(s\) recorded/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Sign & broadcast/ })).toBeDisabled();
  });

  test("fetch guard rejects direct cross-origin RPC and records a leak", async ({ page }) => {
    await openConsole(page);
    const error = await page.evaluate(async () => {
      try {
        await window.fetch("https://data-seed-prebsc-1-s1.bnbchain.org:8545", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        });
        return "resolved";
      } catch (err) {
        return err instanceof Error ? err.message : String(err);
      }
    });
    expect(error).toContain("Blocked direct request");
    await expect(page.getByText("Signing disabled — policy blocked")).toBeVisible();
    await expect(page.getByText(/leak event\(s\) recorded/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Prepare payout" })).toBeDisabled();
  });

  test("tunnel-off deep link opens a blocked rehearsal scene", async ({ page }) => {
    await openConsole(page, "/?demo=tunnel-off");
    await expect(page.getByText("Signing disabled — policy blocked")).toBeVisible();
    await expect(page.getByText("Rehearsal fixture: tunnel unavailable — signing disabled.")).toBeVisible();
  });

  test("IP-match deep link opens a blocked rehearsal scene", async ({ page }) => {
    await openConsole(page, "/?demo=ip-match");
    await expect(page.getByText("Signing disabled — policy blocked")).toBeVisible();
    await expect(page.getByText("Rehearsal fixture: source IPs match — signing disabled.")).toBeVisible();
  });

  test("mobile layout keeps primary actions reachable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openConsole(page);
    await expect(page.getByRole("button", { name: "Run live preflight" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Rehearsal mode" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Routing report" })).toBeVisible();
  });

  test("reset clears the in-memory signer", async ({ page }) => {
    await openConsole(page);
    await page.getByRole("button", { name: "Rehearsal mode" }).click();
    await expect(page.getByText("Rehearsal ready — simulated checks only")).toBeVisible();
    await page.getByRole("button", { name: "Generate signer" }).click();
    await expect(page.getByText("demo · memory only")).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByRole("button", { name: "Generate signer" })).toBeVisible();
    await expect(page.getByText("demo · memory only")).toHaveCount(0);
  });
});
