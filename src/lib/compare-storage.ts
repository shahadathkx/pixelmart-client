const compareStorageKey = "pixelmart:compare-product-ids";
const maximumCompareItems = 3;

export function getComparedProductIds(): string[] {
  const stored = window.localStorage.getItem(compareStorageKey);
  if (!stored) return [];

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((id): id is string => typeof id === "string" && id.length > 0)
      .slice(0, maximumCompareItems);
  } catch {
    return [];
  }
}

export function addComparedProduct(id: string): void {
  const ids = getComparedProductIds();
  if (ids.includes(id)) return;
  if (ids.length >= maximumCompareItems) {
    throw new Error("You can compare up to 3 products at a time.");
  }
  window.localStorage.setItem(compareStorageKey, JSON.stringify([...ids, id]));
}

export function removeComparedProduct(id: string): void {
  const ids = getComparedProductIds().filter((productId) => productId !== id);
  window.localStorage.setItem(compareStorageKey, JSON.stringify(ids));
}
