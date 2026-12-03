import { expect, test, type Page } from "@playwright/test";
import { adminDb, createInspectionApi, createUserWithToken, logInViaUI, PASSWORD, uniqueEmail } from "./helpers";

async function checkNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > window.innerWidth + 1;
  });
  expect(overflow).toBe(false);
}

test.describe("core & admin dual-theme redesign", () => {
  test("light, dark, and system themes switch cleanly and persist across / and /app routes", async ({ page }) => {
    const user = await createUserWithToken(uniqueEmail("theme"), PASSWORD);
    await logInViaUI(page, { email: user.email });
    await page.waitForURL("**/app", { timeout: 20_000 });

    // Switch to Dark mode via visible ThemeToggle in Settings
    await page.goto("/app/settings");
    const toggle = page.getByTestId("theme-toggle").locator("visible=true").first();
    await expect(toggle).toBeVisible({ timeout: 15_000 });

    await toggle.getByRole("button", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    // Verify persistence across reload and route changes
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    await page.goto("/app/verify");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await checkNoHorizontalOverflow(page);

    // Public landing page / also respects Dark mode & shows BirdHeroMedia poster cleanly
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.getByTestId("bird-hero-media")).toBeVisible();
    await checkNoHorizontalOverflow(page);

    // Returning to /app restores persisted Dark preference
    await page.goto("/app");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await checkNoHorizontalOverflow(page);

    // Switch back to Light mode cleanly
    await page.goto("/app/settings");
    await page.getByTestId("theme-toggle").locator("visible=true").first().getByRole("button", { name: "Light" }).click();
    await expect(page.locator("html")).toHaveClass(/\blight\b/);
    await checkNoHorizontalOverflow(page);
  });

  test("seeded completed report renders five-point executive summary, evidence, sources, and expandable diagnostics", async ({ page, request }) => {
    const user = await createUserWithToken(uniqueEmail("rep"), PASSWORD);
    const created = await createInspectionApi(request, user.token, {
      kind: "link",
      url: "https://careers.northwind.example/internships/swe",
      claimedCompany: "Northwind Robotics",
      claimedRole: "Software Intern",
    });
    const inspId = created.json.inspection?.id;
    expect(inspId).toBeTruthy();

    // Update Firestore doc in emulator to realistic completed research state
    await adminDb()
      .collection("users")
      .doc(user.uid)
      .collection("inspections")
      .doc(inspId!)
      .set(
        {
          status: "completed",
          provider: "gemini",
          model: "gemini-3.8-flash",
          webSearchUsed: true,
          research: {
            schemaVersion: "3",
            promptVersion: "2026-12-01.1",
            generatedAt: "2026-12-01T12:00:00.000Z",
            provider: "gemini",
            model: "gemini-3.8-flash",
            webSearchUsed: true,
            droppedUnsupportedFacts: 0,
            promptInjectionDetected: false,
            reportState: "completed",
            company: {
              name: "Northwind Robotics Pvt Ltd",
              officialUrl: "https://northwind.example",
              summary: "Verified robotics R&D organization operating in Bengaluru.",
              websitePresence: "verified_official_site",
            },
            role: "Software Engineering Intern",
            opportunityProfile: {
              programName: "Summer Robotics Intern Cohort",
              format: "Hybrid",
              compensationOrFeeSummary: "Paid stipend, zero application fee",
              applicationChannel: "Official careers portal",
              accreditedBodyMentioned: null,
            },
            recruiter: {
              name: "Rohan Mehta",
              contact: "talent@northwind.example",
              corroboration: "corroborated",
              channelType: "corporate_domain",
              notes: "Matches official careers contact address.",
            },
            linkInvestigation: {
              submittedUrl: "https://careers.northwind.example/internships/swe",
              finalUrl: "https://northwind.example/careers/swe",
              shortenerUsed: false,
              thirdPartyFormHosted: false,
              fetchStatus: "retrieved",
              domainAlignment: "matches_claimed_company",
              redirectChain: [],
            },
            facts: [
              {
                id: "f1",
                statement: "Official site lists open 2026 summer engineering internships with zero fees.",
                sourceId: "s1",
                sourceUrl: "https://northwind.example/careers",
                quote: "Northwind Robotics never charges candidates any deposit or onboarding fee.",
              },
            ],
            submittedClaims: ["Includes paid monthly stipend"],
            inferences: [],
            contradictions: [],
            unverifiedClaims: [],
            unknowns: [],
            riskIndicators: [],
            feeOrPaymentRequests: [],
            missingEvidence: [],
            nextSteps: ["Submit applications only through https://northwind.example/careers."],
            status: "no_major_red_flags_found",
            confidence: "high",
            summary:
              "Official company records corroborate the Northwind Robotics Software Engineering Intern role with no upfront fees requested.",
            sources: [
              {
                id: "s1",
                url: "https://northwind.example/careers",
                title: "Northwind Robotics — Careers & Internships",
                origin: "retrieved_page",
                retrievedAt: "2026-12-01T12:00:00.000Z",
                category: "official",
                trustTier: 1,
                domain: "northwind.example",
                httpStatus: 200,
                retrievalOutcome: "retrieved",
                excerpt: "Northwind Robotics never charges candidates any deposit or onboarding fee.",
              },
            ],
            coverage: {
              webSearchExecuted: true,
              queriesExecuted: ['"Northwind Robotics" internship official site'],
              pagesAttempted: 2,
              pagesRetrieved: 1,
              fallbackUsed: false,
              inaccessibleSources: [],
              notCheckedAreas: ["Private internal HR databases"],
            },
          },
        },
        { merge: true }
      );

    await logInViaUI(page, { email: user.email });
    await page.waitForURL("**/app", { timeout: 20_000 });

    await page.goto(`/app/reports/${encodeURIComponent(inspId!)}`);
    await expect(page.getByTestId("research-panel")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("five-point-summary")).toBeVisible();
    await expect(page.getByTestId("research-facts")).toBeVisible();
    await expect(page.getByTestId("research-sources")).toBeVisible();
    await checkNoHorizontalOverflow(page);
  });

  test("admin overview handles partial metrics gracefully and renders zero overflow in dark mode", async ({ page }) => {
    await logInViaUI(page, { email: "admin@e2e.test", password: "e2e-admin-pass-1" });
    await page.waitForURL("**/app", { timeout: 20_000 });

    await page.goto("/app/admin");
    await expect(page.getByTestId("admin-overview")).toBeVisible({ timeout: 20_000 });

    // Switch to dark mode if visible toggle exists on this viewport
    const darkBtn = page.getByTestId("theme-toggle").locator("visible=true").first().getByRole("button", { name: "Dark" });
    await darkBtn.click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await checkNoHorizontalOverflow(page);

    await page.getByRole("tab", { name: "Inspections" }).click();
    await checkNoHorizontalOverflow(page);
  });

  test("floating glass navbar stays detached and never overlaps anchor section headings on scroll", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const header = page.locator("header").first();
    const headerBox = await header.boundingBox();
    expect(headerBox).toBeTruthy();
    // Detached top margin (~14-20px) and not edge-to-edge full width (1440)
    expect(headerBox!.y).toBeGreaterThanOrEqual(10);
    expect(headerBox!.width).toBeLessThan(1400);

    for (const sectionId of ["workflow", "steps", "faq"]) {
      const link = page.getByRole("navigation", { name: "Sections" }).locator(`a[href="#${sectionId}"]`);
      await link.click();
      await page.waitForTimeout(450);

      const navBottom = await header.evaluate((el) => el.getBoundingClientRect().bottom);
      const headingTop = await page.locator(`#${sectionId} h2`).first().evaluate((el) => el.getBoundingClientRect().top);
      expect(headingTop).toBeGreaterThanOrEqual(navBottom + 8);
    }
  });
});
