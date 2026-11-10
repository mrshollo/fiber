/**
 * Format distance to a clear string to avoid dot/comma confusion.
 * Example: 22.581 km becomes "22 km 581 m"
 */
export function formatKm(km: number | undefined): string {
  if (km === undefined || isNaN(km)) return "0 m";
  
  const wholeKm = Math.floor(km);
  const meters = Math.round((km - wholeKm) * 1000);
  
  if (wholeKm === 0) {
    return `${meters} m`;
  }
  
  if (meters === 0) {
    return `${wholeKm} km`;
  }
  
  return `${wholeKm} km ${meters} m`;
}

/**
 * Format meters. Example: 1500 becomes "1.500 m"
 */
export function formatM(m: number | undefined): string {
  if (m === undefined || isNaN(m)) return "0 m";
  
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
  }).format(m);
  
  return `${formatted} m`;
}
