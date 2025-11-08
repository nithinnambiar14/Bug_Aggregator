// backend/src/scrapers/redbus-scraper.js
const puppeteer = require('puppeteer');
const BaseScraper = require('./base-scraper');
const Bus = require('../models/bus.model');

class RedBusScraper extends BaseScraper {
  constructor() {
    super('RedBus');
    this.baseUrl = 'https://www.redbus.in';
  }

  // Format city names for RedBus URL
  formatCityForUrl(cityName) {
    return cityName.toLowerCase().replace(/\s+/g, '-');
  }

  // Build RedBus search URL
  buildSearchUrl(source, destination, date) {
    const formattedSource = this.formatCityForUrl(source);
    const formattedDest = this.formatCityForUrl(destination);
    
    // Format date as DDMMMYYYY (e.g., 01Dec2024)
    const dateObj = new Date(date);
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = dateObj.toLocaleString('en-US', { month: 'short' });
    const year = dateObj.getFullYear();
    const formattedDate = `${day}${month}${year}`;
    
    return `${this.baseUrl}/bus-tickets/${formattedSource}-to-${formattedDest}?fromCityName=${source}&fromCityId=&toCityName=${destination}&toCityId=&onward=${formattedDate}`;
  }

  async scrape(source, destination, date) {
    console.log(`🚌 Starting RedBus scrape: ${source} → ${destination} on ${date}`);
    
    try {
      await this.init();
      
      const searchUrl = this.buildSearchUrl(source, destination, date);
      console.log(`📍 URL: ${searchUrl}`);
      
      // Navigate to search results
      await this.page.goto(searchUrl, { 
        waitUntil: 'networkidle2',
        timeout: 60000 
      });

      // Wait for page to load
      console.log('⏳ Waiting for page to load...');
      await this.delay(3000);
      
      // Wait for bus listings to load - try multiple selectors
      console.log('⏳ Waiting for bus listings...');
      
      // Try to wait for various possible selectors (including RedBus CSS module patterns)
      const possibleSelectors = [
        '[class*="busTitle"]',
        '[class*="busDetail"]',
        '[class*="busType"]',
        '[data-testid="bus-card"]',
        '.bus-item',
        '[class*="bus-item"]',
        '[class*="busCard"]',
        '[class*="BusCard"]',
        '[id*="bus-item"]',
        'div[class*="list"] > div',
        '.search-result-item'
      ];
      
      let foundSelector = false;
      for (const selector of possibleSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 5000 });
          console.log(`✅ Found selector: ${selector}`);
          foundSelector = true;
          break;
        } catch (e) {
          // Continue to next selector
        }
      }

      // Check for no results or error messages
      const noResultsSelectors = [
        '.oops',
        '[class*="no-results"]',
        '[class*="noResults"]',
        '[class*="not-found"]'
      ];
      
      for (const selector of noResultsSelectors) {
        const noResults = await this.page.$(selector);
        if (noResults) {
          const noResultsText = await this.page.evaluate(el => el.textContent, noResults);
          console.log(`ℹ️ No buses found: ${noResultsText}`);
          return [];
        }
      }

      // Take screenshot for debugging
      await this.screenshot('search-results');

      // Scroll to load all buses
      await this.autoScroll();
      
      // Additional delay to ensure dynamic content loads
      await this.delay(2000);
      
      // Debug: Log page structure and sample elements
      const pageInfo = await this.page.evaluate(() => {
        const allDivs = Array.from(document.querySelectorAll('div'));
        const busDivs = allDivs.filter(div => {
          const text = div.textContent || '';
          const classList = div.className || '';
          return (classList.toLowerCase().includes('bus') || 
                  text.includes('₹') || 
                  text.match(/\d{1,2}:\d{2}\s*(AM|PM)/i));
        }).slice(0, 5);
        
        return {
          title: document.title,
          url: window.location.href,
          divCount: allDivs.length,
          busDivsCount: busDivs.length,
          sampleBusDiv: busDivs[0] ? {
            className: busDivs[0].className,
            textContent: busDivs[0].textContent?.substring(0, 200),
            innerHTML: busDivs[0].innerHTML?.substring(0, 300)
          } : null,
          allClasses: Array.from(new Set(
            Array.from(document.querySelectorAll('[class]'))
              .map(el => el.className)
              .filter(c => c.includes('bus') || c.includes('card') || c.includes('item'))
              .slice(0, 20)
          ))
        };
      });
      console.log('📄 Page Info:', JSON.stringify(pageInfo, null, 2));

      // Extract bus data with improved selectors
      const buses = await this.page.evaluate(() => {
        const debugInfo = [];
        // Try multiple selector patterns (prioritizing RedBus CSS module classes)
        const selectors = [
          '[class*="busTitleWrapper"]',
          '[class*="busDetailItem"]',
          '[class*="busTitle"]',
          '[class*="busType"]',
          '[class*="busDetails"]',
          '[data-testid="bus-card"]',
          '.bus-item',
          '[class*="bus-item"]',
          '[class*="busCard"]',
          '[class*="BusCard"]',
          '[class*="bus-card"]',
          'div[class*="list"] > div',
          '.search-result-item',
          '[id*="bus-item"]'
        ];
        
        let busElements = [];
        
        // First, find elements with bus-related classes
        const busClassElements = Array.from(document.querySelectorAll('[class*="busTitle"], [class*="busDetail"]'));
        
        if (busClassElements.length > 0) {
          // Find parent containers that have full bus information
          const uniqueParents = new Set();
          busClassElements.forEach(el => {
            // Navigate up to find the parent container with full bus card info
            let parent = el;
            let bestParent = null;
            
            for (let i = 0; i < 7 && parent; i++) {
              const text = parent.textContent || '';
              // Look for containers with time, price, and sufficient content
              const hasTime = /\d{1,2}:\d{2}/.test(text);
              const hasPrice = /[₹]|Rs?\.?\s*\d{3,}/.test(text); // At least 3 digits for price
              const hasEnoughContent = text.length > 150;
              
              if (hasTime && hasPrice && hasEnoughContent) {
                bestParent = parent;
                break;
              }
              
              // If we found a likely container but want to check parent for more complete info
              if (hasEnoughContent && (hasTime || hasPrice)) {
                bestParent = parent;
              }
              
              parent = parent.parentElement;
            }
            
            if (bestParent) {
              uniqueParents.add(bestParent);
            }
          });
          
          busElements = Array.from(uniqueParents);
          debugInfo.push(`Found ${busElements.length} bus card containers from ${busClassElements.length} title elements`);
        } else {
          // Fallback to selector-based search
          for (const selector of selectors) {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
              busElements = Array.from(elements);
              debugInfo.push(`Found ${elements.length} elements with selector: ${selector}`);
              break;
            }
          }
        }
        
        // If still no elements found, try finding by structure
        if (busElements.length === 0) {
          // Look for containers that might have bus info - broader search
          const allDivs = Array.from(document.querySelectorAll('div'));
          busElements = allDivs.filter(el => {
            const text = el.textContent || '';
            const hasTime = /\d{1,2}:\d{2}/.test(text);
            const hasPrice = /[₹]|Rs?\.?\s*\d{3,}/.test(text); // At least 3 digits
            const hasBusInfo = text.length > 150 && (hasTime || hasPrice);
            return hasBusInfo;
          }).filter((el, index, arr) => {
            // Remove nested elements (keep only parent containers)
            return !arr.some(other => other !== el && other.contains(el));
          });
          
          // If still nothing, do a broader structural search
          if (busElements.length === 0) {
            const allDivs = Array.from(document.querySelectorAll('div'));
            busElements = allDivs.filter(el => {
              const text = el.textContent || '';
              const hasTime = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.test(text);
              const hasPrice = /[₹]|\bRs?\.?\s*\d/i.test(text);
              const hasBusInfo = text.length > 100 && (hasTime || hasPrice);
              return hasBusInfo;
            }).filter((el, index, arr) => {
              // Remove nested elements (keep only parent containers)
              return !arr.some(other => other !== el && other.contains(el));
            });
          }
          console.log(`Found ${busElements.length} potential bus elements by structure`);
        }
        
        // Log details about found elements
        debugInfo.push(`Total bus elements found: ${busElements.length}`);
        if (busElements.length > 0) {
          debugInfo.push(`Sample element text (first 500 chars): ${busElements[0].textContent?.substring(0, 500)}`);
          debugInfo.push(`Sample element classes: ${busElements[0].className}`);
        }
        
        const results = [];

        busElements.forEach((busEl, index) => {
          debugInfo.push(`\nProcessing bus element ${index + 1}/${busElements.length}`);
          try {
            const text = busEl.textContent || '';
            
            // Extract bus name/operator - try multiple patterns
            let busName = 'Unknown Bus';
            
            // Try different selectors
            const selectors = [
              '[class*="travels"]',
              '[class*="operator"]',
              '[class*="name"]',
              'h3',
              'h4',
              '[class*="title"]',
              'strong',
              'b'
            ];
            
            for (const selector of selectors) {
              const el = busEl.querySelector(selector);
              if (el?.textContent?.trim()) {
                busName = el.textContent.trim();
                break;
              }
            }
            
            // If still not found, try to extract from text
            if (busName === 'Unknown Bus') {
              const lines = text.split('\n').filter(l => l.trim().length > 3);
              busName = lines[0] || 'Unknown Bus';
            }
            
            // Extract bus type
            const busTypeMatch = text.match(/(AC|SLEEPER|SEATER|SEMI[\s-]?SLEEPER|NON[-\s]?AC)/i);
            const busType = busTypeMatch ? busTypeMatch[1] : 'AC';

            // Extract departure time - look for time patterns (12-hour and 24-hour formats)
            const timePatterns = [
              /(\d{1,2}):(\d{2})\s*(AM|PM)/gi,  // 12-hour format
              /(\d{1,2}):(\d{2})/g  // 24-hour or simple format
            ];
            
            let times = [];
            for (const pattern of timePatterns) {
              const matches = text.match(pattern);
              if (matches && matches.length > 0) {
                times = matches;
                break;
              }
            }
            
            // Filter out unlikely times (hours > 23, minutes > 59, or very small numbers)
            times = times.filter(t => {
              const parts = t.match(/(\d{1,2}):(\d{2})/);
              if (parts) {
                const hour = parseInt(parts[1]);
                const min = parseInt(parts[2]);
                return hour <= 23 && min <= 59 && hour > 0;
              }
              return false;
            });
            
            const departureTime = times[0] || '';
            const arrivalTime = times[1] || '';

            // Extract duration
            const durationMatch = text.match(/(\d+)\s*(h|hr|hour|hours)?\s*(\d+)?\s*(m|min|minute|minutes)?/i);
            const duration = durationMatch ? durationMatch[0] : '';

            // Extract price - look for ₹ symbol or Rs (avoid model numbers like "9600")
            // Prices are typically 3+ digits and appear near currency symbols
            const pricePatterns = [
              /[₹]\s*(\d{1,3}(?:,\d{2,3})*(?:\.\d{2})?)/g,
              /Rs\.?\s*(\d{1,3}(?:,\d{2,3})*(?:\.\d{2})?)/gi,
              /\b(\d{3,}(?:,\d{2,3})*)\s*(?:Rs|₹|INR|rupees?)/gi
            ];
            
            let price = 0;
            for (const pattern of pricePatterns) {
              const matches = [...text.matchAll(pattern)];
              for (const match of matches) {
                const p = parseFloat(match[1].replace(/,/g, ''));
                // Valid price range: 100 to 50000 (avoid model numbers)
                if (p >= 100 && p <= 50000 && p > price) {
                  price = p;
                }
              }
            }

            // Extract seats available
            const seatsMatch = text.match(/(\d+)\s*(seat|seats)/i);
            const seats = seatsMatch ? parseInt(seatsMatch[1]) : 0;

            // Extract rating
            const ratingMatch = text.match(/(\d+\.?\d*)\s*(?:star|rating|\/)/i);
            const rating = ratingMatch ? parseFloat(ratingMatch[1]) : 0;

            // Extract operator name
            const operator = busName.split(/[\s-]+/)[0] || busName;

            // Extract amenities
            const amenities = [];
            const amenityKeywords = ['wifi', 'charging', 'blanket', 'pillow', 'water', 'snacks', 'ac', 'sleeper'];
            amenityKeywords.forEach(keyword => {
              if (text.toLowerCase().includes(keyword)) {
                amenities.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
              }
            });

            // Log extracted data
            debugInfo.push(`  Bus Name: ${busName}`);
            debugInfo.push(`  Departure Time: ${departureTime}`);
            debugInfo.push(`  Price: ${price}`);
            debugInfo.push(`  Times found: ${times.length}`);
            
            // Only add if we have essential data
            if (departureTime && price > 0 && busName !== 'Unknown Bus') {
              const busData = {
                busName: busName.substring(0, 100), // Limit length
                busType,
                operatorName: operator.substring(0, 50),
                departureTime,
                arrivalTime,
                duration,
                basePrice: price,
                availableSeats: seats,
                rating,
                amenities: amenities.slice(0, 10) // Limit amenities
              };
              debugInfo.push(`  ✅ Added bus: ${busData.busName} - ₹${busData.basePrice}`);
              results.push(busData);
            } else {
              debugInfo.push(`  ❌ Skipped - Missing data (departureTime: ${departureTime}, price: ${price}, busName: ${busName})`);
            }
          } catch (err) {
            console.error(`Error parsing bus item ${index}:`, err);
          }
        });

        return { results, debugInfo };
      });
      
      // Log debug info (only in development)
      if (process.env.NODE_ENV === 'development' && buses.debugInfo && buses.debugInfo.length > 0) {
        console.log('\n📋 Extraction Debug Info:');
        buses.debugInfo.forEach(msg => console.log(msg));
      }
      
      const extractedBuses = buses.results || buses;

      console.log(`✅ Scraped ${extractedBuses.length} buses from RedBus`);

      // Save to database
      const savedBuses = await this.saveBuses(extractedBuses, source, destination, date);
      
      return savedBuses;

    } catch (error) {
      console.error('❌ RedBus scraping error:', error.message);
      await this.screenshot('error');
      throw error;
    } finally {
      await this.close();
    }
  }

  async autoScroll() {
    await this.page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;

          if (totalHeight >= scrollHeight) {
            clearInterval(timer);
            resolve();
          }
        }, 100);
      });
    });
    
    await this.delay(2000);
  }

  async saveBuses(buses, source, destination, date) {
    const savedBuses = [];
    const normalizedSource = this.normalizeCity(source);
    const normalizedDestination = this.normalizeCity(destination);

    for (const bus of buses) {
      try {
        // Map busType to schema enum values
        let busType = 'Non-AC'; // default
        const busTypeStr = (bus.busType || '').toUpperCase();
        if (busTypeStr.includes('AC') && !busTypeStr.includes('NON')) {
          busType = 'AC';
        } else if (busTypeStr.includes('SLEEPER') && busTypeStr.includes('SEMI')) {
          busType = 'Semi-Sleeper';
        } else if (busTypeStr.includes('SLEEPER')) {
          busType = 'Sleeper';
        } else if (busTypeStr.includes('NON') || busTypeStr.includes('NON-AC')) {
          busType = 'Non-AC';
        } else {
          // Default to AC if we can't determine
          busType = 'AC';
        }

        // Generate route number (can be improved later)
        const routeNumber = `${normalizedSource}-${normalizedDestination}-${bus.departureTime.replace(':', '')}-${Date.now() % 10000}`;

        const busData = {
          routeNumber,
          from: normalizedSource,
          to: normalizedDestination,
          source: normalizedSource,
          departureTime: bus.departureTime || '00:00',
          arrivalTime: bus.arrivalTime || '00:00',
          duration: bus.duration || 'N/A',
          price: bus.basePrice || 0,
          operator: bus.operatorName || bus.busName || 'Unknown',
          busType,
          availableSeats: bus.availableSeats || 0,
          amenities: bus.amenities || []
        };

        const savedBus = await Bus.create(busData);
        savedBuses.push(savedBus);
      } catch (error) {
        console.error('Error saving bus:', error.message);
        // Log more details about the bus that failed
        console.error('Failed bus data:', JSON.stringify(bus, null, 2));
      }
    }

    console.log(`💾 Saved ${savedBuses.length} buses to database`);
    return savedBuses;
  }
}

module.exports = RedBusScraper;