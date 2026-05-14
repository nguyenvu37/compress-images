import chalk from "chalk";
import { formatSize, compressionRatio } from "./file-utils.js";
import path from "path";

/**
 * Print the application header.
 */
export function printHeader() {
  console.log();
  console.log(chalk.bold.cyan("  ╔══════════════════════════════════════════╗"));
  console.log(chalk.bold.cyan("  ║") + chalk.bold.white("   🖼️  Image Compressor → WebP + JPG      ") + chalk.bold.cyan("║"));
  console.log(chalk.bold.cyan("  ╚══════════════════════════════════════════╝"));
}

/**
 * Print compression results summary.
 *
 * @param {object[]} results - Array of compression result objects
 */
export function printSummary(results) {
  const successful = results.filter((r) => !r.error && !r.skipped);
  const skipped = results.filter((r) => r.skipped);
  const failed = results.filter((r) => r.error);

  const totalOriginal = successful.reduce((sum, r) => sum + r.originalSize, 0);
  const totalWebp = successful.reduce((sum, r) => sum + r.webpSize, 0);
  const totalJpg = successful.reduce((sum, r) => sum + r.jpgSize, 0);

  console.log();
  console.log(chalk.bold.white("\n  📊 Compression Summary"));
  console.log(chalk.dim("  " + "─".repeat(85)));

  // Successful files
  if (successful.length > 0) {
    console.log(chalk.green(`\n  ✅ Successfully compressed: ${successful.length} file(s)`));
    console.log();

    // Table header
    console.log(
      chalk.dim("  ") +
        chalk.bold.white(padRight("File", 22)) +
        chalk.bold.white(padRight("Original", 11)) +
        chalk.bold.white(padRight("WebP", 11)) +
        chalk.bold.white(padRight("Saved", 9)) +
        chalk.bold.white(padRight("JPG", 11)) +
        chalk.bold.white(padRight("Saved", 9)) +
        chalk.bold.white("Time")
    );
    console.log(chalk.dim("  " + "─".repeat(85)));

    for (const result of successful) {
      const filename = truncate(path.basename(result.input), 21);
      const original = formatSize(result.originalSize);
      const webp = formatSize(result.webpSize);
      const jpg = formatSize(result.jpgSize);
      const webpSaved = compressionRatio(result.originalSize, result.webpSize);
      const jpgSaved = compressionRatio(result.originalSize, result.jpgSize);
      const duration = result.duration ? `${result.duration}ms` : "-";

      const webpPercent = parseFloat(webpSaved);
      const jpgPercent = parseFloat(jpgSaved);
      const webpColor = webpPercent > 50 ? chalk.green : webpPercent > 20 ? chalk.yellow : chalk.red;
      const jpgColor = jpgPercent > 50 ? chalk.green : jpgPercent > 20 ? chalk.yellow : chalk.red;

      console.log(
        chalk.dim("  ") +
          chalk.white(padRight(filename, 22)) +
          chalk.dim(padRight(original, 11)) +
          chalk.cyan(padRight(webp, 11)) +
          webpColor(padRight(webpSaved, 9)) +
          chalk.magenta(padRight(jpg, 11)) +
          jpgColor(padRight(jpgSaved, 9)) +
          chalk.dim(duration)
      );
    }
  }

  // Skipped files
  if (skipped.length > 0) {
    console.log(chalk.yellow(`\n  ⏭️  Skipped (already exist): ${skipped.length} file(s)`));
  }

  // Failed files
  if (failed.length > 0) {
    console.log(chalk.red(`\n  ❌ Failed: ${failed.length} file(s)`));
    for (const result of failed) {
      console.log(chalk.red(`     • ${path.basename(result.input)}: ${result.error}`));
    }
  }

  // Total summary
  console.log(chalk.dim("\n  " + "─".repeat(85)));
  console.log(
    chalk.bold.white("  📦 Total Original:     ") + chalk.dim(formatSize(totalOriginal))
  );
  console.log(
    chalk.bold.white("  📦 Total WebP:         ") +
      chalk.cyan(formatSize(totalWebp)) +
      chalk.dim(" (saved ") +
      chalk.green(compressionRatio(totalOriginal, totalWebp)) +
      chalk.dim(")")
  );
  console.log(
    chalk.bold.white("  📦 Total JPG:          ") +
      chalk.magenta(formatSize(totalJpg)) +
      chalk.dim(" (saved ") +
      chalk.green(compressionRatio(totalOriginal, totalJpg)) +
      chalk.dim(")")
  );

  const totalSavedWebp = totalOriginal - totalWebp;
  if (totalSavedWebp > 0) {
    console.log(
      chalk.bold.white("  💾 Best Saved (WebP):  ") +
        chalk.green(formatSize(totalSavedWebp))
    );
  }

  console.log();
}

function padRight(str, len) {
  return str.length >= len ? str : str + " ".repeat(len - str.length);
}

function truncate(str, maxLen) {
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen - 3) + "...";
}
