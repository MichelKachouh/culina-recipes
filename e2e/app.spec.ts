import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";

const recipes = [
  {
    id: 1,
    name: "Italian Margherita Pizza",
    ingredients: ["Pizza dough", "Tomatoes", "Mozzarella"],
    instructions: [
      "Stretch the dough.",
      "Add the toppings.",
      "Bake until crisp.",
    ],
    prepTimeMinutes: 20,
    cookTimeMinutes: 15,
    servings: 4,
    difficulty: "Easy",
    cuisine: "Italian",
    caloriesPerServing: 420,
    tags: ["Italian", "Pizza"],
    image: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
    rating: 4.9,
    reviewCount: 215,
    mealType: ["Dinner"],
  },
  {
    id: 2,
    name: "Thai Green Curry",
    ingredients: ["Coconut milk", "Vegetables"],
    instructions: ["Simmer the curry."],
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    servings: 3,
    difficulty: "Medium",
    cuisine: "Thai",
    caloriesPerServing: 360,
    tags: ["Asian"],
    image: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
    rating: 4.7,
    reviewCount: 88,
    mealType: ["Lunch"],
  },
];

async function fulfillApi(route: Route) {
  const url = new URL(route.request().url());
  if (url.pathname.endsWith("/tags"))
    return route.fulfill({ json: ["Italian", "Asian", "Pizza"] });
  const detailId = url.pathname.match(/\/recipes\/(\d+)$/)?.[1];
  if (detailId)
    return route.fulfill({
      json:
        recipes.find((recipe) => recipe.id === Number(detailId)) ?? recipes[0],
    });
  const selected = url.pathname.includes("/search")
    ? recipes.filter((recipe) =>
        recipe.name
          .toLowerCase()
          .includes(url.searchParams.get("q")?.toLowerCase() ?? ""),
      )
    : url.pathname.includes("/tag/Italian")
      ? recipes.filter((recipe) => recipe.tags.includes("Italian"))
      : recipes;
  return route.fulfill({
    json: {
      recipes: selected,
      total: url.pathname === "/recipes" ? 24 : selected.length,
      skip: Number(url.searchParams.get("skip") ?? 0),
      limit: 12,
    },
  });
}

async function mockApi(page: Page) {
  await page.route("https://dummyjson.com/recipes**", fulfillApi);
}

test.beforeEach(async ({ page }, testInfo) => {
  await mockApi(page);
  if (!testInfo.title.includes("welcomes a new chef")) {
    await page.addInitScript(() =>
      localStorage.setItem("recipe-explorer-chef-name", "Test Chef"),
    );
  }
});

test("welcomes a new chef and remembers their name", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", {
    name: "Hello chef, what should we call you?",
  });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Your name").fill("michel");
  await dialog.getByRole("button", { name: "Let’s cook" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Hi Michel. Edit your profile" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Hi Michel. Edit your profile" }),
  ).toBeVisible();
  await expect(dialog).not.toBeVisible();
});

test("uses two initials and accepts an optional profile photo", async ({
  page,
}) => {
  await page.goto("/");
  const profileButton = page.getByRole("button", {
    name: "Hi Test Chef. Edit your profile",
  });
  await expect(profileButton.locator(".avatar")).toHaveText("TC");
  await profileButton.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Your name").fill("Chef Michel");
  await dialog.getByLabel("Add a photo").setInputFiles({
    name: "avatar.png",
    mimeType: "image/png",
    buffer: Buffer.from("profile-picture"),
  });
  await dialog.getByRole("button", { name: "Let’s cook" }).click();
  await expect(
    page
      .getByRole("button", { name: "Hi Chef Michel. Edit your profile" })
      .locator(".avatar img"),
  ).toBeVisible();
});

test("collection remains accessible and usable at each viewport", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Find your next favorite" }),
  ).toBeVisible();
  await expect(page.locator(".card:not(.skeleton)").first()).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("dark editorial theme and open filter have no detectable accessibility violations", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".card:not(.skeleton)").first()).toBeVisible();
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Filter by categories" }).click();
  await expect(
    page.getByRole("listbox", { name: "Recipe categories" }),
  ).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("search and filter reset URL state sensibly", async ({ page }) => {
  await page.goto("/?page=2&sort=name");
  await page.getByRole("searchbox", { name: "Search recipes" }).fill("pizza");
  await page.getByRole("searchbox", { name: "Search recipes" }).press("Enter");
  await expect(page).toHaveURL(/q=pizza/);
  await expect(page).not.toHaveURL(/page=/);
  await expect(
    page.getByRole("heading", { name: "Italian Margherita Pizza" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Filter by categories" }).click();
  await page.getByRole("option", { name: "Dinner", exact: true }).click();
  await expect(page).toHaveURL(/tags=Dinner/);
  await expect(page).toHaveURL(/q=pizza/);
});

test("pagination and sorting compose in the URL", async ({ page }) => {
  await page.goto("/?tags=Dinner");
  await page.getByRole("button", { name: "Sort recipes" }).click();
  await page.getByRole("option", { name: "Cook time" }).click();
  await expect(page).toHaveURL(/tags=Dinner/);
  await expect(page).toHaveURL(/sort=cookTimeMinutes/);
  await page.goto("/?sort=name");
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page).toHaveURL(/sort=name/);
});

test("multiple categories and rating can be composed and cleared together", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Filter by categories" }).click();
  await page.getByRole("option", { name: "Dinner", exact: true }).click();
  await page.getByRole("option", { name: "Lunch", exact: true }).click();
  await page.getByRole("button", { name: "Show recipes" }).click();
  await page.getByRole("button", { name: "Minimum rating" }).click();
  await page.getByRole("option", { name: "4.8 and up" }).click();
  await expect(page).toHaveURL(/tags=Dinner%2CLunch/);
  await expect(page).toHaveURL(/rating=4.8/);
  await expect(page.getByText("Dinner", { exact: true }).last()).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page).toHaveURL("/");
});

test("detail route presents all required recipe information", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "View Italian Margherita Pizza" })
    .click();
  await expect(page).toHaveURL(/recipe\/1/);
  await expect(
    page.getByRole("heading", { name: "Italian Margherita Pizza", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Ingredients" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Instructions" }),
  ).toBeVisible();
  await expect(page.getByText("420")).toBeVisible();
  await expect(page.getByText("Difficulty")).toBeVisible();
  await expect(page.getByText("Prep")).toBeVisible();
  await expect(page.getByText("Cook", { exact: true })).toBeVisible();
});

test("favorites survive refresh and remain available when recipe requests fail", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator(".card:not(.skeleton)")
    .first()
    .getByRole("button")
    .click();
  await page.reload();
  await page.getByRole("link", { name: /Saved/ }).click();
  await page.unrouteAll();
  await page.route("https://dummyjson.com/recipes**", (route) =>
    route.abort("internetdisconnected"),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Italian Margherita Pizza" }),
  ).toBeVisible();
});

test("shows a retryable error after a failed request and recovers", async ({
  page,
}) => {
  await page.unrouteAll();
  let disconnected = true;
  await page.route("https://dummyjson.com/recipes**", (route) =>
    disconnected ? route.abort("internetdisconnected") : fulfillApi(route),
  );
  await page.goto("/?q=network-failure");
  await expect(page.getByRole("alert")).toContainText("Check your connection");
  disconnected = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No recipes found.")).toBeVisible();
});

test("skeleton remains visible on a throttled response", async ({ page }) => {
  await page.unrouteAll();
  await page.route("https://dummyjson.com/recipes**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    await fulfillApi(route);
  });
  await page.goto("/");
  await expect(page.locator(".skeleton").first()).toBeVisible();
  await expect(page.locator(".card:not(.skeleton)").first()).toBeVisible();
});

test("offers ingredient suggestions and dietary filters", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("searchbox", { name: "Search recipes" })
    .fill("mozzarella");
  await expect(
    page.getByRole("listbox", { name: "Recipe suggestions" }),
  ).toBeVisible();
  await page.getByRole("option", { name: /Italian Margherita Pizza/ }).click();
  await expect(page).toHaveURL(/q=Italian\+Margherita\+Pizza/);
  await page.getByRole("button", { name: "Filter by dietary needs" }).click();
  await page.getByRole("option", { name: "Vegetarian" }).click();
  await expect(page).toHaveURL(/diet=vegetarian/);
});

test("scales servings and presents step-by-step cooking mode", async ({
  page,
}) => {
  await page.goto("/recipe/1");
  await page.getByRole("button", { name: "Increase servings" }).click();
  await expect(page.getByLabel("Adjust servings").getByText("5")).toBeVisible();
  await page.getByRole("button", { name: "Cook mode" }).click();
  await expect(
    page.getByRole("dialog", { name: "Italian Margherita Pizza" }),
  ).toContainText("Step 1 of 3");
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Step 2 of 3");
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Step 3 of 3");
  await page.getByRole("button", { name: /Done/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: "Find your next favorite" }),
  ).toBeVisible();
});

test("adds recipe ingredients to the persistent shopping list", async ({
  page,
}) => {
  await page.goto("/recipe/1");
  await page
    .getByRole("button", { name: "Add ingredients to shopping list" })
    .click();
  await page.getByRole("link", { name: "Shopping list" }).click();
  await expect(
    page.getByRole("heading", { name: "Shopping list" }),
  ).toBeVisible();
  await expect(page.getByText("Pizza dough")).toBeVisible();
});

test("organizes saved recipes into custom collections", async ({ page }) => {
  await page.goto("/");
  await page
    .locator(".card:not(.skeleton)")
    .first()
    .getByRole("button")
    .click();
  await page.getByRole("link", { name: "Recipe collections" }).click();
  await page.getByLabel("New collection name").fill("Weeknight");
  await page.getByRole("button", { name: "Create" }).click();
  const collection = page.getByRole("article").filter({ hasText: "Weeknight" });
  await collection.getByText("Italian Margherita Pizza").click();
  await expect(collection).toContainText("1 recipe");
  await expect(
    collection.getByRole("link", { name: /Italian Margherita Pizza/ }),
  ).toBeVisible();
  await collection.getByRole("button", { name: "Rename Weeknight" }).click();
  await page
    .getByRole("textbox", { name: "Rename Weeknight" })
    .fill("Dinner parties");
  await page.getByRole("button", { name: "Save" }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Dinner parties" }),
  ).toBeVisible();
});

test("shows recently viewed recipes on return to discovery", async ({
  page,
}) => {
  await page.goto("/recipe/1");
  await expect(
    page.getByRole("heading", { name: "Italian Margherita Pizza", level: 1 }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Culina home" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Recently viewed" }),
  ).toBeVisible();
});
