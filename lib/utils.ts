// Utility functions for Hair Rap by Yoyo Break Management System

// Hash a 6-digit numeric PIN using SHA-256 via Web Crypto API (supported in Node & Browser)
export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  // Simple salt added to the PIN to prevent lookup table/dictionary attacks on 6-digit space
  const data = encoder.encode(pin + "hair-rap-salt-yoyo-2026");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

// Format duration in seconds to "MM:SS" or "HH:MM:SS"
export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  const mStr = m.toString().padStart(2, '0');
  const sStr = s.toString().padStart(2, '0');

  if (h > 0) {
    const hStr = h.toString().padStart(2, '0');
    return `${hStr}:${mStr}:${sStr}`;
  }
  return `${mStr}:${sStr}`;
}

// Format duration in seconds to "Xm Ys" or "Xh Ym Zs"
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || isNaN(seconds)) return '0s';
  if (seconds < 0) seconds = 0;
  
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) {
    return `${h}h ${m}m ${s}s`;
  }
  if (m > 0) {
    return `${m}m ${s}s`;
  }
  return `${s}s`;
}

// Format raw ISO date/time string to local readable format
export function formatLocalDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '--';
  try {
    const date = new Date(isoString);
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch (e) {
    return isoString;
  }
}

// Format raw ISO time to Local 24h/12h hour time
export function formatLocalTimeOnly(isoString: string | null | undefined): string {
  if (!isoString) return '--';
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch (e) {
    return isoString;
  }
}

// Format raw ISO date to readable date
export function formatLocalDateOnly(isoString: string | null | undefined): string {
  if (!isoString) return '--';
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (e) {
    return isoString;
  }
}

// Check if a timestamp is on "today" (local date)
export function isTodayLocal(isoString: string): boolean {
  const localDate = new Date(isoString).toDateString();
  const todayDate = new Date().toDateString();
  return localDate === todayDate;
}

// Helper to escape values in CSV field
function escapeCsvValue(val: any): string {
  if (val === null || val === undefined) return '';
  let str = String(val);
  // Replace double quotes with escaped double quotes
  str = str.replace(/"/g, '""');
  // Wrap field in double quotes if it contains comma, quotes, or newlines
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str}"`;
  }
  return str;
}

// Exporter functions to generate Excel-compatible CSV downloads
export function downloadCsv(headers: string[], rows: any[][], filename: string) {
  // Prep headers and rows
  const headerLine = headers.map(escapeCsvValue).join(',');
  const rowLines = rows.map(r => r.map(escapeCsvValue).join(','));
  
  // Combine into final string, separate with standard CR+LF
  const csvContent = [headerLine, ...rowLines].join('\r\n');
  
  // Add UTF-8 BOM so Excel opens it with correct encoding instantly
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  // Create browser download link
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
