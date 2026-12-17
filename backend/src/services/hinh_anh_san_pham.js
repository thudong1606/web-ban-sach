const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const uploadDirectory = path.resolve(__dirname, '../../uploads/products');
const mimeExtensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};
const maxImageBytes = 2 * 1024 * 1024;

async function saveProductImages(images = []) {
  if (!Array.isArray(images) || images.length > 8) {
    throw new Error('Bạn chỉ có thể chọn tối đa 8 ảnh cho một sản phẩm.');
  }

  await fs.mkdir(uploadDirectory, { recursive: true });
  const saved = [];
  for (const image of images) {
    if (typeof image !== 'string' || !image.trim()) continue;
    const value = image.trim();
    const match = value.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      if (value.length > 500 || (!/^https?:\/\//i.test(value) && !value.startsWith('/uploads/'))) {
        throw new Error('Ảnh phải là tệp JPEG, PNG, WEBP, GIF hoặc đường dẫn ảnh hợp lệ.');
      }
      saved.push(value);
      continue;
    }

    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > maxImageBytes) {
      throw new Error('Mỗi ảnh phải có dung lượng tối đa 2 MB.');
    }
    const extension = mimeExtensions[mime];
    const filename = `${crypto.randomUUID()}.${extension}`;
    await fs.writeFile(path.join(uploadDirectory, filename), buffer, { flag: 'wx' });
    saved.push(`/uploads/products/${filename}`);
  }
  return saved;
}

function parseProductImages(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

module.exports = { saveProductImages, parseProductImages };
