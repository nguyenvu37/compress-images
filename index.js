import { program } from "commander";
import { compressImages } from "./src/compressor.js";
import { getImageFiles } from "./src/file-utils.js";
import { printSummary, printHeader } from "./src/logger.js";
import chalk from "chalk";
import cliProgress from "cli-progress";
import path from "path";
import fs from "fs";

// CLI configuration
program
  .name("compress-images")
  .description("Compress images to WebP format while maintaining good quality")
  .version("1.0.0")
  .argument("[input]", "Input directory containing images", "./input")
  .option("-o, --output <dir>", "Output directory for compressed images", "./output")
  .option("-q, --quality <number>", "WebP quality (1-100, higher = better quality)", "50")
  .option("--jpg-quality <number>", "JPG quality (1-100), defaults to quality + 5 if not set")
  .option(
    "-e, --effort <number>",
    "Compression effort (0-6, higher = slower but smaller)",
    "6"
  )
  .option("--lossless", "Use lossless compression (larger file size)", false)
  .option(
    "--resize <widthxheight>",
    'Resize images (e.g. "1920x1080", "800x" for width only)'
  )
  .option(
    "--max-dimension <pixels>",
    "Max width/height in pixels (auto-resize larger images, 0 to disable)",
    "1920"
  )
  .option("--keep-structure", "Keep original folder structure in output", false)
  .option("--overwrite", "Overwrite existing files in output", false)
  .option(
    "--extensions <exts>",
    "Comma-separated list of extensions to process",
    "jpg,jpeg,png,gif,bmp,tiff,tif,avif,heif,heic,svg"
  )
  .action(async (input, options) => {
    try {
      await run(input, options);
    } catch (error) {
      console.error(chalk.red(`\n❌ Error: ${error.message}`));
      process.exit(1);
    }
  });

program.parse();

async function run(inputDir, options) {
  printHeader();

  const quality = parseInt(options.quality, 10);
  const jpgQuality = options.jpgQuality ? parseInt(options.jpgQuality, 10) : quality + 5;
  const effort = parseInt(options.effort, 10);
  const maxDimension = parseInt(options.maxDimension, 10);

  // Validate options
  if (quality < 1 || quality > 100) {
    throw new Error("Quality must be between 1 and 100");
  }
  if (effort < 0 || effort > 6) {
    throw new Error("Effort must be between 0 and 6");
  }

  // Parse resize option
  let resize = null;
  if (options.resize) {
    const parts = options.resize.split("x");
    resize = {
      width: parts[0] ? parseInt(parts[0], 10) : undefined,
      height: parts[1] ? parseInt(parts[1], 10) : undefined,
    };
    if (!resize.width && !resize.height) {
      throw new Error('Invalid resize format. Use "WIDTHxHEIGHT", "WIDTHx", or "xHEIGHT"');
    }
  }

  // Resolve paths
  const inputPath = path.resolve(inputDir);
  const outputPath = path.resolve(options.output);

  // Check input directory exists
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input directory not found: ${inputPath}`);
  }

  // Create output directory
  if (!fs.existsSync(outputPath)) {
    fs.mkdirSync(outputPath, { recursive: true });
  }

  // Get image files
  const extensions = options.extensions.split(",").map((ext) => ext.trim());
  const imageFiles = await getImageFiles(inputPath, extensions);

  if (imageFiles.length === 0) {
    console.log(chalk.yellow("\n⚠️  No image files found in the input directory."));
    console.log(chalk.dim(`   Searched: ${inputPath}`));
    console.log(chalk.dim(`   Extensions: ${extensions.join(", ")}`));
    return;
  }

  console.log(chalk.cyan(`\n📁 Input:  ${inputPath}`));
  console.log(chalk.cyan(`📂 Output: ${outputPath}`));
  console.log(chalk.cyan(`📷 Found ${chalk.bold(imageFiles.length)} image(s) to compress\n`));

  // Settings summary
  console.log(chalk.dim("─".repeat(50)));
  console.log(chalk.white("  ⚙️  Settings:"));
  console.log(chalk.dim(`     WebP Quality: ${quality}`));
  console.log(chalk.dim(`     JPG Quality:  ${jpgQuality}`));
  console.log(chalk.dim(`     Effort:       ${effort}`));
  console.log(chalk.dim(`     Lossless:     ${options.lossless ? "Yes" : "No"}`));
  if (maxDimension > 0) {
    console.log(chalk.dim(`     Max Size:     ${maxDimension}px`));
  }
  if (resize) {
    console.log(
      chalk.dim(`     Resize:       ${resize.width || "auto"}x${resize.height || "auto"}`)
    );
  }
  console.log(chalk.dim("─".repeat(50) + "\n"));

  // Progress bar
  const progressBar = new cliProgress.SingleBar(
    {
      format:
        chalk.cyan("  {bar}") +
        chalk.dim(" | ") +
        chalk.white("{percentage}%") +
        chalk.dim(" | ") +
        chalk.green("{value}/{total}") +
        chalk.dim(" | ") +
        chalk.yellow("{filename}"),
      barCompleteChar: "█",
      barIncompleteChar: "░",
      hideCursor: true,
    },
    cliProgress.Presets.shades_classic
  );

  progressBar.start(imageFiles.length, 0, { filename: "Starting..." });

  // Compress images
  const results = await compressImages(imageFiles, {
    inputDir: inputPath,
    outputDir: outputPath,
    quality,
    jpgQuality,
    effort,
    lossless: options.lossless,
    resize,
    maxDimension: maxDimension > 0 ? maxDimension : null,
    keepStructure: options.keepStructure,
    overwrite: options.overwrite,
    onProgress: (current, filename) => {
      progressBar.update(current, { filename: truncateFilename(filename, 30) });
    },
  });

  progressBar.stop();

  // Print summary
  printSummary(results);
}

function truncateFilename(filename, maxLength) {
  if (filename.length <= maxLength) return filename;
  const ext = path.extname(filename);
  const name = path.basename(filename, ext);
  const truncated = name.substring(0, maxLength - ext.length - 3) + "...";
  return truncated + ext;
}
