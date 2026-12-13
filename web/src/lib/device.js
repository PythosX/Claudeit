const DEVICE_ID_KEY = "claudeit_device_id";

export function getSavedDeviceId() {
  return localStorage.getItem(DEVICE_ID_KEY) || null;
}

export function saveDeviceId(id) {
  if (id) localStorage.setItem(DEVICE_ID_KEY, id);
}

export function detectDeviceMetadata() {
  const ua = navigator.userAgent || "";
  let device_type = "desktop";
  if (/iPad|Tablet/i.test(ua)) device_type = "tablet";
  else if (/Android|iPhone|Mobile/i.test(ua)) device_type = "mobile";

  let os_name = "Unknown OS";
  if (/Windows/i.test(ua)) os_name = "Windows";
  else if (/Android/i.test(ua)) os_name = "Android";
  else if (/iPhone|iPad|iOS/i.test(ua)) os_name = "iOS";
  else if (/Mac OS/i.test(ua)) os_name = "macOS";
  else if (/Linux/i.test(ua)) os_name = "Linux";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/Chrome\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua)) browser = "Safari";

  const device_name = `${os_name} ${browser}`;
  return {
    device_name,
    device_type,
    browser,
    os_name,
    device_id: getSavedDeviceId(),
  };
}

export function formatRelativeTime(iso) {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString();
}
