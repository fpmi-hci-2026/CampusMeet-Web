/** Shared fetch contract for the Lab 4 environment demo. */
export async function loadEvents(baseUrl, fetchImpl = fetch) {
  const response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/events`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`CampusMeet API: HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.items) || !Number.isInteger(data.total)) {
    throw new Error('CampusMeet API: неверный формат каталога');
  }
  return data;
}
