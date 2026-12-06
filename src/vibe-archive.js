import { constants } from 'node:fs';
import { lstat, open, opendir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { zipSync } from 'fflate';

const MiB = 1024 * 1024;
const MAX_ARCHIVE_BYTES = 20 * MiB;
const MAX_EXPANDED_BYTES = 50 * MiB;
const MAX_FILE_BYTES = 10 * MiB;
const MAX_FILES = 500;
const THUMBNAIL_NAMES = ['ilinks-preview.png', 'ilinks-preview.jpg', 'ilinks-preview.webp'];
const STATIC_EXTENSIONS = new Set(
  '.html .htm .css .js .mjs .cjs .json .map .webmanifest .txt .xml .csv .wasm .svg .png .jpg .jpeg .gif .webp .avif .ico .bmp .woff .woff2 .ttf .otf .eot .mp3 .m4a .ogg .oga .wav .aac .flac .mp4 .webm .ogv .vtt .pdf'.split(' ')
);

async function readStaticFile(filename, relativePath, expected) {
  if (expected.size > MAX_FILE_BYTES) throw new Error(`File exceeds 10 MiB: ${relativePath}`);
  const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);
  const file = await open(filename, flags);
  try {
    const current = await file.stat();
    if (!current.isFile() || current.dev !== expected.dev ||
        current.ino !== expected.ino || current.size !== expected.size) {
      throw new Error(`File changed while packaging: ${relativePath}`);
    }

    // Read at most the inspected size plus one byte, even if the file grows.
    const buffer = Buffer.alloc(expected.size + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, length);
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    if (length !== expected.size || (await file.stat()).mtimeMs !== expected.mtimeMs) {
      throw new Error(`File changed while packaging: ${relativePath}`);
    }
    return buffer.subarray(0, length);
  } finally {
    await file.close();
  }
}

export async function createVibeArchive(projectPath, thumbnailPath) {
  const resolved = path.resolve(projectPath);
  const input = await lstat(resolved);
  const files = Object.create(null);
  if (input.isFile()) {
    if (!/\.html?$/i.test(path.basename(resolved))) {
      throw new Error('Choose a standalone .html or .htm file, or a static output directory with index.html.');
    }
    files['index.html'] = await readStaticFile(resolved, path.basename(resolved), input);
  } else if (input.isDirectory()) {
    await collectDirectory(resolved, files, thumbnailPath !== undefined);
  } else {
    throw new Error('Choose a regular HTML file or static output directory. Symbolic links are unsupported.');
  }

  if (thumbnailPath !== undefined) {
    if (!path.isAbsolute(thumbnailPath)) throw new Error('Use an absolute local screenshot path.');
    const extension = path.extname(thumbnailPath).toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.webp'].includes(extension)) {
      throw new Error('The website screenshot must use PNG, JPEG, or WebP format.');
    }
    const info = await lstat(thumbnailPath);
    if (!info.isFile()) throw new Error('The website screenshot must be a regular file. Symbolic links are unsupported.');
    const thumbnail = await readStaticFile(thumbnailPath, path.basename(thumbnailPath), info);
    if (!isThumbnailImage(thumbnail, extension)) throw new Error('The website screenshot contents do not match its image format.');
    for (const filename of THUMBNAIL_NAMES) delete files[filename];
    files[`ilinks-preview${extension === '.jpeg' ? '.jpg' : extension}`] = thumbnail;
  }

  const entries = Object.values(files);
  if (entries.length > MAX_FILES) throw new Error('A Vibe project supports up to 500 files, including its screenshot.');
  if (entries.reduce((bytes, file) => bytes + file.byteLength, 0) > MAX_EXPANDED_BYTES) {
    throw new Error('The static website exceeds 50 MiB before compression, including its screenshot.');
  }
  const archive = zipSync(files, { level: 3 });
  if (archive.byteLength > MAX_ARCHIVE_BYTES) throw new Error('The ZIP archive exceeds 20 MiB.');
  return archive;
}

function isThumbnailImage(image, extension) {
  if (extension === '.png') return image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (extension === '.webp') return image.subarray(0, 4).toString() === 'RIFF' && image.subarray(8, 12).toString() === 'WEBP';
  return image.length >= 3 && image[0] === 255 && image[1] === 216 && image[2] === 255;
}

async function collectDirectory(resolved, files, replacePreview) {
  const root = await realpath(resolved);
  const entry = await lstat(path.join(root, 'index.html')).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!entry?.isFile()) {
    throw new Error('The static output directory must contain a regular index.html file at its root.');
  }

  let fileCount = 0;
  let expandedBytes = 0;
  async function collect(directory, prefix) {
    if (await realpath(directory) !== directory) {
      throw new Error(`Symbolic links are unsupported: ${prefix}`);
    }
    for await (const dirent of await opendir(directory)) {
      if (dirent.name === '.DS_Store') continue;
      const relativePath = prefix + dirent.name;
      if (replacePreview && !prefix && THUMBNAIL_NAMES.includes(relativePath)) continue;
      if (dirent.name.startsWith('.') || /[\\:\p{Cc}]/u.test(dirent.name) || Buffer.byteLength(relativePath) > 512) {
        throw new Error(`Unsupported static file or directory name: ${relativePath}`);
      }
      const filename = path.join(directory, dirent.name);
      const info = await lstat(filename);
      if (info.isDirectory()) {
        await collect(filename, relativePath + '/');
        continue;
      }
      if (!info.isFile()) {
        throw new Error(`Only regular files are allowed. Remove the symbolic link or special file: ${relativePath}`);
      }
      if (!STATIC_EXTENSIONS.has(path.extname(dirent.name).toLowerCase())) {
        throw new Error(`Unsupported file type: ${relativePath}. Choose the built static website directory.`);
      }
      fileCount++;
      expandedBytes += info.size;
      if (fileCount > MAX_FILES) throw new Error('A Vibe project supports up to 500 files.');
      if (expandedBytes > MAX_EXPANDED_BYTES) throw new Error('The static website exceeds 50 MiB before compression.');
      files[relativePath] = await readStaticFile(filename, relativePath, info);
    }
  }

  await collect(root, '');
  if (!files['index.html']) throw new Error('index.html changed while packaging.');
}
