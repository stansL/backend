/**
 * Image Processing Service
 * Handles image upload, validation, processing, and optimization
 */

import sharp from 'sharp';
import { fileTypeFromBuffer } from 'file-type';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import logger from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const CONFIG = {
  avatar: {
    size: 300, // 300x300 pixels
    quality: 85,
    format: 'jpeg',
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
  }
};

/**
 * Validate uploaded image file
 * @param {Buffer} buffer - Image file buffer
 * @param {number} fileSize - Original file size
 * @returns {Promise<Object>} Validation result
 */
export const validateImage = async (buffer, fileSize) => {
  try {
    // Check file size
    if (fileSize > CONFIG.avatar.maxFileSize) {
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${CONFIG.avatar.maxFileSize / 1024 / 1024}MB`
      };
    }

    // Verify actual file type from buffer (not just extension)
    const fileType = await fileTypeFromBuffer(buffer);
    
    if (!fileType) {
      return {
        valid: false,
        error: 'Unable to determine file type. Please upload a valid image.'
      };
    }

    if (!CONFIG.avatar.allowedMimeTypes.includes(fileType.mime)) {
      return {
        valid: false,
        error: `Invalid file type. Allowed types: JPEG, PNG, WebP, GIF`
      };
    }

    // Verify it's actually a valid image that Sharp can process
    try {
      const metadata = await sharp(buffer).metadata();
      
      // Check if dimensions are reasonable (not too small or absurdly large)
      if (metadata.width < 50 || metadata.height < 50) {
        return {
          valid: false,
          error: 'Image is too small. Minimum dimensions: 50x50 pixels'
        };
      }

      if (metadata.width > 10000 || metadata.height > 10000) {
        return {
          valid: false,
          error: 'Image dimensions are too large. Maximum: 10000x10000 pixels'
        };
      }

    } catch (sharpError) {
      return {
        valid: false,
        error: 'Invalid or corrupted image file'
      };
    }

    return {
      valid: true,
      fileType: fileType.mime,
      ext: fileType.ext
    };

  } catch (error) {
    logger.error('Image validation error:', error);
    return {
      valid: false,
      error: 'Failed to validate image'
    };
  }
};

/**
 * Process avatar image - resize, compress, and optimize
 * @param {Buffer} buffer - Original image buffer
 * @param {string} filename - Original filename
 * @returns {Promise<Object>} Processing result with file paths
 */
export const processAvatarImage = async (buffer, filename) => {
  try {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const baseFilename = `avatar-${timestamp}-${randomStr}`;
    
    const uploadsDir = path.join(__dirname, '../../public/uploads/avatars');
    const originalPath = path.join(uploadsDir, 'original', `${baseFilename}-original.jpg`);
    const processedPath = path.join(uploadsDir, 'processed', `${baseFilename}.jpg`);

    // Save original (for potential reprocessing later)
    await sharp(buffer)
      .jpeg({ quality: 95 })
      .toFile(originalPath);

    // Process image: resize, crop to square, optimize
    await sharp(buffer)
      .resize(CONFIG.avatar.size, CONFIG.avatar.size, {
        fit: 'cover', // Crop to fill the dimensions
        position: 'center' // Center crop
      })
      .rotate() // Auto-rotate based on EXIF orientation
      .jpeg({
        quality: CONFIG.avatar.quality,
        progressive: true,
        mozjpeg: true, // Use mozjpeg for better compression
      })
      // Remove all metadata for privacy and smaller file size
      .withMetadata(false)
      .toFile(processedPath);

    // Get file stats
    const stats = await fs.stat(processedPath);
    const originalStats = await fs.stat(originalPath);

    logger.info(`Avatar processed successfully: ${baseFilename}.jpg (${stats.size} bytes, original: ${originalStats.size} bytes)`);

    return {
      success: true,
      originalPath: `/uploads/avatars/original/${baseFilename}-original.jpg`,
      processedPath: `/uploads/avatars/processed/${baseFilename}.jpg`,
      filename: `${baseFilename}.jpg`,
      size: stats.size,
      originalSize: originalStats.size,
      dimensions: {
        width: CONFIG.avatar.size,
        height: CONFIG.avatar.size,
      },
    };

  } catch (error) {
    logger.error('Image processing error:', error);
    throw new Error('Failed to process image');
  }
};

/**
 * Delete avatar files (both original and processed)
 * @param {string} avatarPath - Path to the processed avatar (e.g., /uploads/avatars/processed/avatar-123.jpg)
 * @returns {Promise<boolean>} Success status
 */
export const deleteAvatarFiles = async (avatarPath) => {
  try {
    // Only delete custom uploaded avatars, not preset avatars
    if (!avatarPath || !avatarPath.includes('/uploads/avatars/')) {
      return true; // Not a custom avatar, nothing to delete
    }

    const uploadsDir = path.join(__dirname, '../../public/uploads/avatars');
    const filename = path.basename(avatarPath);
    const baseFilename = filename.replace('.jpg', '');
    
    const processedPath = path.join(uploadsDir, 'processed', filename);
    const originalPath = path.join(uploadsDir, 'original', `${baseFilename}-original.jpg`);

    // Delete processed file
    try {
      await fs.unlink(processedPath);
      logger.info(`Deleted processed avatar: ${filename}`);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        logger.error(`Failed to delete processed avatar: ${error.message}`);
      }
    }

    // Delete original file
    try {
      await fs.unlink(originalPath);
      logger.info(`Deleted original avatar: ${baseFilename}-original.jpg`);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        logger.error(`Failed to delete original avatar: ${error.message}`);
      }
    }

    return true;

  } catch (error) {
    logger.error('Error deleting avatar files:', error);
    return false;
  }
};

export default {
  validateImage,
  processAvatarImage,
  deleteAvatarFiles,
  CONFIG,
};
