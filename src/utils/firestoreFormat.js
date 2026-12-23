/**
 * Converts a Firestore field value into a plain JS representation for JSON serialization.
 */
export function serializeFirestoreValue(value) {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value?.toDate === "function") {
    return value.toDate().toISOString();
  }
  if (typeof value === "object" && "latitude" in value && "longitude" in value && Object.keys(value).length === 2) {
    return { latitude: value.latitude, longitude: value.longitude };
  }
  if (typeof value === "object" && "path" in value && "id" in value && typeof value.firestore === "object") {
    return value.path;
  }
  if (Array.isArray(value)) {
    return value.map(serializeFirestoreValue);
  }
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = serializeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

/**
 * Formats a Firestore field value into a human-readable string for UI display.
 */
export function formatDisplayValue(value) {
  if (value === null) return "null";
  if (value === undefined) return "—";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value;
  if (typeof value?.toDate === "function") {
    return value.toDate().toLocaleString();
  }
  if (typeof value === "object" && "latitude" in value && "longitude" in value && Object.keys(value).length === 2) {
    return `${value.latitude.toFixed(4)}, ${value.longitude.toFixed(4)}`;
  }
  if (typeof value === "object" && "path" in value && "id" in value && typeof value.firestore === "object") {
    return `ref: ${value.path}`;
  }
  if (Array.isArray(value)) {
    return `[${value.length} item${value.length === 1 ? "" : "s"}]`;
  }
  if (typeof value === "object") {
    return JSON.stringify(serializeFirestoreValue(value));
  }
  return String(value);
}

/**
 * Returns a short type label for a Firestore value.
 */
export function getValueType(value) {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value?.toDate === "function") return "timestamp";
  if (Array.isArray(value)) return "array";
  if (typeof value === "object" && "latitude" in value && "longitude" in value && Object.keys(value).length === 2) {
    return "geopoint";
  }
  if (typeof value === "object" && "path" in value && "id" in value && typeof value.firestore === "object") {
    return "reference";
  }
  return typeof value;
}
