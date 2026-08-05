import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('collection remains accessible and usable at each viewport', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Find your next favorite' })).toBeVisible()
  await expect(page.locator('.card:not(.skeleton)').first()).toBeVisible()
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('dark editorial theme has no detectable accessibility violations', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.card:not(.skeleton)').first()).toBeVisible()
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Filter by tag' }).click()
  await expect(page.getByRole('listbox', { name: 'Recipe tags' })).toBeVisible()
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('URL state resets sensibly for search and filters', async ({ page }) => {
  await page.goto('/?page=2&sort=name')
  await page.getByRole('searchbox', { name: 'Search recipes' }).fill('pizza')
  await page.getByRole('searchbox', { name: 'Search recipes' }).press('Enter')
  await expect(page).toHaveURL(/q=pizza/)
  await expect(page).not.toHaveURL(/page=/)
  await expect(page.getByText('No recipes found.')).not.toBeVisible()
  await expect(page.locator('.card:not(.skeleton)').first()).toBeVisible()
  await page.getByRole('button', { name: 'Filter by tag' }).click()
  await page.getByRole('option', { name: 'Italian', exact: true }).click()
  await expect(page).toHaveURL(/tag=Italian/)
  await expect(page).not.toHaveURL(/q=/)
})

test('favorites survive refresh and remain available when recipe requests fail', async ({ page }) => {
  await page.goto('/')
  const firstHeart = page.locator('.card:not(.skeleton)').first().getByRole('button')
  await firstHeart.click()
  await page.reload()
  await page.getByRole('link', { name: /Saved/ }).click()
  await page.route('https://dummyjson.com/recipes/**', (route) => route.abort('internetdisconnected'))
  await page.reload()
  await expect(page.locator('.card:not(.skeleton)').first()).toBeVisible()
})

test('shows a retryable error after a failed request and recovers', async ({ page }) => {
  await page.route('https://dummyjson.com/recipes**', (route) => route.abort('internetdisconnected'))
  await page.goto('/?q=network-failure')
  await expect(page.getByRole('alert')).toContainText('Check your connection')
  await page.unroute('https://dummyjson.com/recipes**')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('No recipes found.')).toBeVisible()
})

test('skeleton remains visible on a throttled response', async ({ page }) => {
  await page.route('https://dummyjson.com/recipes?**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 900))
    await route.continue()
  })
  await page.goto('/')
  await expect(page.locator('.skeleton').first()).toBeVisible()
  await expect(page.locator('.card:not(.skeleton)').first()).toBeVisible()
})
