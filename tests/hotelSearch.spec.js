const { test } = require('@playwright/test');

test('Find best hotel (highest rating + lowest price)', async ({ page }) => {

  const SEARCH_CONFIG = {
    location: 'Goa',
    checkin: '2026-06-10',
    checkout: '2026-06-15'
  };

  const url = `https://www.booking.com/searchresults.html?ss=${SEARCH_CONFIG.location}&checkin=${SEARCH_CONFIG.checkin}&checkout=${SEARCH_CONFIG.checkout}&group_adults=2&group_children=2&age=5&age=3&no_rooms=1`;

  
  await page.goto(url);
  await page.waitForLoadState('domcontentloaded');
  await page.getByRole('button', { name: /dismiss/i }).click().catch(() => {});
  await page.waitForSelector('[data-testid="property-card"]', { timeout: 60000 });
  await page.locator('[data-testid="sorters-dropdown-trigger"]').click();
  await page.getByText('Best reviewed & lowest price', { exact: true })
    .click()
    .catch(async () => {
      await page.getByText(/Best reviewed/i).click();
    });

  await page.waitForLoadState('networkidle');
  const hotels = await page.$$eval('[data-testid="property-card"]', cards => {
    return cards.map(card => {

      const name =
        card.querySelector('[data-testid="title"]')?.innerText ||
        card.querySelector('h3')?.innerText ||
        "N/A";
      
      let rating = 0;
      const ratingElement =
        card.querySelector('[data-testid="review-score"]') ||
        card.querySelector('[aria-label*="Scored"]');

      if (ratingElement) {
        const match = ratingElement.innerText.match(/(\d+(\.\d+)?)/);
        rating = match ? parseFloat(match[0]) : 0;
      }
 
      let price = Infinity;
      const priceElement =
        card.querySelector('[data-testid="price-and-discounted-price"]') ||
        card.querySelector('[data-testid="price"]') ||
        card.querySelector('[aria-label*="price"]');

      if (priceElement) {
        const match = priceElement.innerText.replace(/,/g, '').match(/\d+/);
        price = match ? parseInt(match[0]) : Infinity;
      }

      const link = card.querySelector('a')?.href || "";

      return { name, rating, price, link };
    });
  });

  
  console.log("Sample hotels:", hotels.slice(0, 5)); 
  const validHotels = hotels.filter(h => h.rating > 0 && h.price !== Infinity);

  if (validHotels.length === 0) {
    console.log("❌ No valid hotels found");
    return;
  }

  const maxRating = Math.max(...validHotels.map(h => h.rating));
  const topRated = validHotels.filter(h => h.rating === maxRating);

  const bestHotel = topRated.reduce((min, h) =>
    h.price < min.price ? h : min
  );

  
  console.log("\n Expected Output");
  console.log(`Name: ${bestHotel.name}`);
  console.log(`City: ${SEARCH_CONFIG.location}`);
  console.log(`Rating: ${bestHotel.rating}`);
  console.log(`Price per night (INR): ₹${bestHotel.price}`);
  console.log(`Total (5 nights): ₹${bestHotel.price * 5}`);
  console.log(`URL: ${bestHotel.link}`);

});