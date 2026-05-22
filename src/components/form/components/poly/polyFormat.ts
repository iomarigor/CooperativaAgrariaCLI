/**
 * Formato de exportación: cada vértice es "longitud; latitud; altitud",
 * los vértices se separan con " | " (pipe con espacios).
 */
export interface PolyPoint {
  longitude: number;
  latitude: number;
  altitude: number;
}

export function serializePoly(points: PolyPoint[]): string {
  return points
    .map(
      (p) =>
        `${p.longitude}; ${p.latitude}; ${p.altitude}`
    )
    .join(' | ');
}

export function parsePoly(value: string | null | undefined): PolyPoint[] {
  if (!value || typeof value !== 'string' || !value.trim()) {
    return [];
  }
  const parts = value
    .split(' | ')
    .map((s) => s.trim())
    .filter(Boolean);
  const out: PolyPoint[] = [];
  for (const part of parts) {
    const nums = part.split(';').map((s) => s.trim());
    if (nums.length >= 3) {
      const longitude = parseFloat(nums[0]);
      const latitude = parseFloat(nums[1]);
      const altitude = parseFloat(nums[2]);
      if (!Number.isNaN(longitude) && !Number.isNaN(latitude) && !Number.isNaN(altitude)) {
        out.push({ longitude, latitude, altitude });
      }
    }
  }
  return out;
}

export function isValidPolyValue(value: unknown): boolean {
  if (value === undefined || value === null || value === '') {
    return false;
  }
  return parsePoly(String(value)).length >= 3;
}
