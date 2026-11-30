import { test, expect, request } from '@playwright/test';

test.describe('API Tests', () => {
  let apiContext;
  const email = `testuser_${Date.now()}@example.com`;
  const password = 'password123';

  test.beforeAll(async () => {
    const rawContext = await request.newContext({
      baseURL: process.env.BASE_URL || 'https://automationexercise.com/api/',
      extraHTTPHeaders: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
      },
    });

    const wrapResponse = (res) => {
      res.json = async () => {
        const text = await res.text();
        try {
          return JSON.parse(text);
        } catch {
          throw new Error(`API returned invalid JSON (HTTP ${res.status()}). Received: ${text.slice(0, 150)}`);
        }
      };
      return res;
    };

    const withRetry = (targetMethod) => async (url, options) => {
      const maxRetries = 5;
      let lastRes = null;
      let lastErr = null;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const res = await targetMethod(url, options);
          lastRes = wrapResponse(res);
          const status = res.status();
          const text = await res.text();
          const trimmed = text.trim();
          const isHtml = trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html') || trimmed.startsWith('<?xml');
          const isRecoverableStatus = [429, 500, 502, 503, 504].includes(status);

          if (!isHtml && !isRecoverableStatus) {
            return lastRes;
          }

          console.warn(`[API Gateway Retry] ${url} returned ${isHtml ? 'HTML Error Page' : `HTTP ${status}`}. Retrying attempt ${attempt}/${maxRetries}...`);
        } catch (err) {
          lastErr = err;
          console.warn(`[API Gateway Retry] Network exception on ${url}: ${err.message}. Retrying attempt ${attempt}/${maxRetries}...`);
        }

        if (attempt < maxRetries) {
          const backoff = 1500 * Math.pow(1.5, attempt - 1);
          await new Promise((r) => setTimeout(r, backoff));
        }
      }

      if (lastRes) return lastRes;
      throw lastErr;
    };

    apiContext = {
      get: withRetry(rawContext.get.bind(rawContext)),
      post: withRetry(rawContext.post.bind(rawContext)),
      put: withRetry(rawContext.put.bind(rawContext)),
      delete: withRetry(rawContext.delete.bind(rawContext)),
      dispose: rawContext.dispose.bind(rawContext),
    };
  });

  test.afterAll(async () => {
    if (apiContext) {
      await apiContext.dispose();
    }
  });

  test.describe('Product & Brand Catalog APIs', () => {
    test('GET all products list', async () => {
      const response = await apiContext.get('productsList');
      expect(response.status()).toBe(200);

      const data = await response.json();
      expect(data.responseCode).toBe(200);
      expect(Array.isArray(data.products)).toBe(true);
      expect(data.products.length).toBeGreaterThan(0);
    });

    test('Post all products list', async () => {
      const response = await apiContext.post('productsList');
      expect(response.status()).toBe(200);
      expect(await response.text()).toContain('This request method is not supported.');
    });

    test('GET all brands list', async () => {
      const response = await apiContext.get('brandsList');
      expect(response.status()).toBe(200);

      const data = await response.json();
      expect(data.responseCode).toBe(200);
      expect(Array.isArray(data.brands)).toBe(true);
      expect(data.brands.length).toBeGreaterThan(0);
    });

    test('Put all brands list', async () => {
      const response = await apiContext.put('brandsList');
      expect(response.status()).toBe(200);
      expect(await response.text()).toContain('This request method is not supported.');
    });

    test('Post to search products', async () => {
      const response = await apiContext.post('searchProduct', {
        form: {
          search_product: 'top',
        },
      });
      expect(response.status()).toBe(200);

      const data = await response.json();
      expect(data.responseCode).toBe(200);
      expect(Array.isArray(data.products)).toBe(true);
      expect(data.products.length).toBeGreaterThan(0);
    });

    test('Post to search products without search term', async () => {
      const response = await apiContext.post('searchProduct');
      expect(response.status()).toBe(200);

      const data = await response.json();
      expect(data.responseCode).toBe(400);
      expect(data.message).toBe('Bad request, search_product parameter is missing in POST request.');
    });
  });

  test.describe.serial('User Account Lifecycle APIs', () => {

  test('Post to create account API with valid credentials', async () => {
    const response = await apiContext.post('createAccount', {
      form: {
        name: 'Test User',
        email: email,
        password: password,
        title: 'Mr',
        birth_date: '15',
        birth_month: 'June',
        birth_year: '1990',
        firstname: 'Test',
        lastname: 'User',
        company: 'Example Inc',
        address1: '123 Main St',
        address2: 'Apt 4B',
        country: 'United States',
        zipcode: '90210',
        state: 'California',
        city: 'Los Angeles',
        mobile_number: '+11234567890',
      },
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.responseCode).toBe(201);
    expect(data.message).toBe('User created!');
  });

  test('Verify login API with valid credentials', async () => {
    const response = await apiContext.post('verifyLogin', {
      form: {
        email: email,
        password: password,
      },
    });
    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data.responseCode).toBe(200);
    expect(data.message).toBe('User exists!');
  });

  test('Verify login API without Password', async () => {
    const response = await apiContext.post('verifyLogin', {
      form: {
        email: email,
      },
    });
    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data.responseCode).toBe(400);
    expect(data.message).toBe('Bad request, email or password parameter is missing in POST request.');
  });

  test('Delete to verify login API', async () => {
    const response = await apiContext.delete('verifyLogin');
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('This request method is not supported.');
  });

  test('Post to verify login API with invalid credentials', async () => {
    const response = await apiContext.post('verifyLogin', {
      form: {
        email: `invalid_${Date.now()}@example.com`,
        password: 'WrongPassword123',
      },
    });
    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data.responseCode).toBe(404);
    expect(data.message).toBe('User not found!');
  });

  test('Get User details by email', async () => {
    const response = await apiContext.get('getUserDetailByEmail', {
      params: {
        email: email,
      },
    });

    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data.responseCode).toBe(200);
    expect(data.user).toBeDefined();
    expect(data.user.email.toLowerCase()).toBe(email.toLowerCase());
  });

  test('Put to update user account', async () => {
    const response = await apiContext.put('updateAccount', {
      form: {
        name: 'Updated Test User',
        email: email,
        password: password,
        title: 'Mr',
        birth_date: '15',
        birth_month: 'June',
        birth_year: '1990',
        firstname: 'Updated',
        lastname: 'User',
        company: 'Example Inc',
        address1: '456 New St',
        address2: 'Apt 2B',
        country: 'United States',
        zipcode: '90210',
        state: 'California',
        city: 'Los Angeles',
        mobile_number: '+11234567890',
      },
    });

    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data.responseCode).toBe(200);
    expect(data.message).toBe('User updated!');
  });

  test('Delete an account with valid credentials', async () => {
    const response = await apiContext.delete('deleteAccount', {
      form: {
        email: email,
        password: password,
      },
    });

    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data.responseCode).toBe(200);
    expect(data.message).toBe('Account deleted!');
  });
  });
});
