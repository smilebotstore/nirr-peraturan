const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Gagal memuat data (${res.status})`);
  }
  return res.json();
}

export function fetchCategories() {
  return request('/categories');
}

export function fetchCategoryDetail(slug, query = '') {
  const qs = query ? `?q=${encodeURIComponent(query)}` : '';
  return request(`/categories/${encodeURIComponent(slug)}${qs}`);
}

export function searchRegulations({ q = '', category = '', domain = '' } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (domain) params.set('domain', domain);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return request(`/regulations${qs}`);
}

export function fetchRegulationBook(slug) {
  return request(`/regulations/${encodeURIComponent(slug)}`);
}

export function trackRegulationView(slug) {
  return request(`/regulations/${encodeURIComponent(slug)}/view`, {
    method: 'POST'
  }).catch(() => null);
}
