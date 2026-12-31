import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  stages: [
    { duration: '15s', target: 10 }, // warm-up
    { duration: '45s', target: 30 }, // steady read-heavy load
    { duration: '30s', target: 60 }, // push DB pools & tail latency
    { duration: '15s', target: 0 }, // ramp down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Seed initial product IDs once before VUs start
export function setup() {
  const res = http.get(`${BASE_URL}/api/products?page=1&limit=10`, {
    tags: { name: 'setup:list' },
  });

  const ids = [];

  if (res.status === 200) {
    const body = res.json();
    if (Array.isArray(body?.data)) {
      for (const product of body.data) {
        if (product?.id) ids.push(product.id);
      }
    }
  }

  while (ids.length < 5) {
    const createRes = http.post(
      `${BASE_URL}/api/products`,
      JSON.stringify({
        name: `Seed Product ${ids.length + 1}`,
        stock: randomInt(10, 100),
        price: randomInt(10_000, 500_000),
      }),
      { headers: JSON_HEADERS, tags: { name: 'setup:seed' } },
    );

    if (createRes.status === 201) {
      const id = createRes.json('data.id');
      if (id) ids.push(id);
    } else {
      break;
    }
  }

  return { seedIds: ids };
}

// 80% reads (Replica) / 20% writes (Primary)
export default function (data) {
  const roll = Math.random();
  const hasSeedIds = data.seedIds.length > 0;

  if (roll < 0.5 || !hasSeedIds) {
    // 50%: List products -> Replica
    const page = randomInt(1, 3);
    const res = http.get(`${BASE_URL}/api/products?page=${page}&limit=10`, {
      tags: { name: 'GET /api/products' },
    });

    check(res, {
      'GET /api/products status is 200': (r) => r.status === 200,
    });
  } else if (roll < 0.8) {
    // 30%: Get product by ID -> Replica
    const id = data.seedIds[randomInt(0, data.seedIds.length - 1)];
    const res = http.get(`${BASE_URL}/api/products/${id}`, {
      tags: { name: 'GET /api/products/:id' },
    });

    check(res, {
      'GET /api/products/:id status is 200': (r) => r.status === 200,
    });
  } else if (roll < 0.9) {
    // 10%: Create product -> Primary
    const payload = JSON.stringify({
      name: `k6 Product ${__VU}-${__ITER}`,
      stock: randomInt(1, 200),
      price: randomInt(10_000, 1_000_000),
    });
    const res = http.post(`${BASE_URL}/api/products`, payload, {
      headers: JSON_HEADERS,
      tags: { name: 'POST /api/products' },
    });

    check(res, {
      'POST /api/products status is 201': (r) => r.status === 201,
    });
  } else {
    // 10%: Update stock -> Primary
    const id = data.seedIds[randomInt(0, data.seedIds.length - 1)];
    const payload = JSON.stringify({
      stock: randomInt(0, 200),
    });
    const res = http.patch(`${BASE_URL}/api/products/${id}`, payload, {
      headers: JSON_HEADERS,
      tags: { name: 'PATCH /api/products/:id' },
    });

    check(res, {
      'PATCH /api/products/:id status is 200': (r) => r.status === 200,
    });
  }

  sleep(0.2);
}
