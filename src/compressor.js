import sharp from "sharp";
import path from "path";
import fs from "fs";

/**
 * Compress a list of image files to WebP and JPG formats.
 *
 * @param {string[]} imageFiles - Array of absolute image file paths
 * @param {object} options - Compression options
 * @returns {Promise<object[]>} Array of result objects
 */
export async function compressImages(imageFiles, options) {
  const {
    inputDir,
    outputDir,
    quality = 50,
    jpgQuality = 55,
    effort = 6,
    lossless = false,
    resize = null,
    maxDimension = null,
    keepStructure = false,
    overwrite = false,
    onProgress = () => {},
  } = options;

  const results = [];

  for (let i = 0; i < imageFiles.length; i++) {
    const inputFile = imageFiles[i];
    const result = await compressSingleImage(inputFile, {
      inputDir,
      outputDir,
      quality,
      jpgQuality,
      effort,
      lossless,
      resize,
      maxDimension,
      keepStructure,
      overwrite,
    });

    results.push(result);
    onProgress(i + 1, path.basename(inputFile));
  }

  return results;
}

/**
 * Build a sharp pipeline with optional resize, maxDimension, and animated support.
 * Also strips all metadata to reduce file size.
 */
function buildPipeline(inputFile, metadata, resize, maxDimension) {
  const isAnimated = metadata.pages && metadata.pages > 1;
  let pipeline = sharp(inputFile, isAnimated ? { animated: true } : undefined);

  // Apply maxDimension auto-resize (shrinks images larger than max)
  if (maxDimension && (metadata.width > maxDimension || metadata.height > maxDimension)) {
    pipeline = pipeline.resize({
      width: maxDimension,
      height: maxDimension,
      fit: "inside",
      withoutEnlargement: true,
    });
  } else if (resize) {
    pipeline = pipeline.resize({
      width: resize.width || undefined,
      height: resize.height || undefined,
      fit: "inside",
      withoutEnlargement: true,
    });
  }

  // Strip all metadata (EXIF, ICC profile, etc.) to reduce size
  pipeline = pipeline.rotate(); // auto-rotate based on EXIF before stripping

  return pipeline;
}

/**
 * Compress a single image to both WebP and JPG formats.
 */
async function compressSingleImage(inputFile, options) {
  const {
    inputDir,
    outputDir,
    quality,
    jpgQuality,
    effort,
    lossless,
    resize,
    maxDimension,
    keepStructure,
    overwrite,
  } = options;

  const filename = path.basename(inputFile);
  let baseName = path.basename(filename, path.extname(filename)).toLowerCase();
  if (/^\d/.test(baseName)) {
    baseName = "image" + baseName;
  }
  const relativePath = path.relative(inputDir, inputFile);
  const relativeDir = path.dirname(relativePath);

  // Determine output path
  let outputSubDir = outputDir;
  if (keepStructure && relativeDir !== ".") {
    outputSubDir = path.join(outputDir, relativeDir);
  }

  // Create output subdirectory if needed
  if (!fs.existsSync(outputSubDir)) {
    fs.mkdirSync(outputSubDir, { recursive: true });
  }

  // Output file paths for both formats
  const webpFile = path.join(outputSubDir, baseName + ".webp");
  const jpgFile = path.join(outputSubDir, baseName + ".jpg");

  // Skip if both files exist and overwrite is false
  const webpExists = fs.existsSync(webpFile);
  const jpgExists = fs.existsSync(jpgFile);

  if (!overwrite && webpExists && jpgExists) {
    const originalSize = fs.statSync(inputFile).size;
    return {
      input: inputFile,
      outputWebp: webpFile,
      outputJpg: jpgFile,
      originalSize,
      webpSize: fs.statSync(webpFile).size,
      jpgSize: fs.statSync(jpgFile).size,
      skipped: true,
      error: null,
    };
  }

  try {
    const originalSize = fs.statSync(inputFile).size;
    const startTime = Date.now();

    // Get metadata
    const metadata = await sharp(inputFile).metadata();

    // --- WebP output ---
    if (overwrite || !webpExists) {
      const webpPipeline = buildPipeline(inputFile, metadata, resize, maxDimension);
      await webpPipeline
        .webp({
          quality,
          effort,
          lossless,
          smartSubsample: true,
          preset: "photo",
        })
        .toFile(webpFile);
    }

    // --- JPG output ---
    if (overwrite || !jpgExists) {
      const jpgPipeline = buildPipeline(inputFile, metadata, resize, maxDimension);
      await jpgPipeline
        .jpeg({
          quality: jpgQuality,
          mozjpeg: true,
          chromaSubsampling: "4:2:0",
          trellisQuantisation: true,
          overshootDeringing: true,
        })
        .toFile(jpgFile);
    }

    const webpSize = fs.statSync(webpFile).size;
    const jpgSize = fs.statSync(jpgFile).size;
    const duration = Date.now() - startTime;

    return {
      input: inputFile,
      outputWebp: webpFile,
      outputJpg: jpgFile,
      originalSize,
      webpSize,
      jpgSize,
      width: metadata.width,
      height: metadata.height,
      originalFormat: metadata.format,
      duration,
      skipped: false,
      error: null,
    };
  } catch (error) {
    return {
      input: inputFile,
      outputWebp: webpFile,
      outputJpg: jpgFile,
      originalSize: fs.existsSync(inputFile) ? fs.statSync(inputFile).size : 0,
      webpSize: 0,
      jpgSize: 0,
      skipped: false,
      error: error.message,
    };
  }
}
