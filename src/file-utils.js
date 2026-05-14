import fs from "fs";
import path from "path";
import { glob } from "glob";

/**
 * Get all image files from a directory (recursively).
 *
 * @param {string} dir - Directory to scan
 * @param {string[]} extensions - File extensions to include
 * @returns {Promise<string[]>} Array of absolute file paths
 */
export async function getImageFiles(dir, extensions) {
  const patterns = extensions.map((ext) => `**/*.${ext}`);

  const files = await glob(patterns, {
    cwd: dir,
    nocase: true,
    absolute: true,
    nodir: true,
  });

  // Sort files alphabetically for consistent output
  return files.sort((a, b) => a.localeCompare(b));
}

/**
 * Format file size in human-readable format.
 *
 * @param {number} bytes - Size in bytes
 * @returns {string} Formatted size string
 */
export function formatSize(bytes) {
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + units[i];
}

/**
 * Calculate compression ratio percentage.
 *
 * @param {number} original - Original size in bytes
 * @param {number} compressed - Compressed size in bytes
 * @returns {string} Formatted percentage string
 */
export function compressionRatio(original, compressed) {
  if (original === 0) return "0%";
  const ratio = ((1 - compressed / original) * 100).toFixed(1);
  return `${ratio}%`;
}
