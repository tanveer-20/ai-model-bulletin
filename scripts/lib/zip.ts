import { inflateRawSync } from 'node:zlib';

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIR_SIGNATURE = 0x02014b50;
const LOCAL_HEADER_SIGNATURE = 0x04034b50;

/**
 * Extract files from a PKZIP archive buffer using Node's built-in `node:zlib`.
 * Reads the Central Directory so entries using streaming data descriptors are
 * extracted reliably without pulling any external ZIP library.
 */
export function extractZipEntries(zipBuffer: Buffer): Map<string, Buffer> {
  if (zipBuffer.length < 22) {
    throw new Error('Invalid ZIP archive: buffer too small');
  }

  const minOffset = Math.max(0, zipBuffer.length - (22 + 65_535));
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (zipBuffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP archive: end of central directory not found');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const centralDirSize = zipBuffer.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  if (centralDirOffset + centralDirSize > zipBuffer.length) {
    throw new Error('Invalid ZIP archive: central directory exceeds buffer bounds');
  }

  const entries = new Map<string, Buffer>();
  let cursor = centralDirOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (cursor + 46 > zipBuffer.length || zipBuffer.readUInt32LE(cursor) !== CENTRAL_DIR_SIGNATURE) {
      throw new Error(`Invalid ZIP archive: bad central directory header at offset ${cursor}`);
    }

    const compressionMethod = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const fileNameLength = zipBuffer.readUInt16LE(cursor + 28);
    const extraLength = zipBuffer.readUInt16LE(cursor + 30);
    const commentLength = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const fileName = zipBuffer.toString('utf8', cursor + 46, cursor + 46 + fileNameLength);
    cursor += 46 + fileNameLength + extraLength + commentLength;

    if (fileName.endsWith('/')) continue;

    if (
      localHeaderOffset + 30 > zipBuffer.length ||
      zipBuffer.readUInt32LE(localHeaderOffset) !== LOCAL_HEADER_SIGNATURE
    ) {
      throw new Error(`Invalid ZIP archive: bad local file header for "${fileName}"`);
    }

    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > zipBuffer.length) {
      throw new Error(`Invalid ZIP archive: compressed payload out of bounds for "${fileName}"`);
    }

    const compressedSlice = zipBuffer.subarray(dataStart, dataEnd);
    if (compressionMethod === 0) {
      entries.set(fileName, Buffer.from(compressedSlice));
    } else if (compressionMethod === 8) {
      entries.set(fileName, inflateRawSync(compressedSlice));
    } else {
      throw new Error(`Unsupported ZIP compression method ${compressionMethod} for "${fileName}"`);
    }
  }

  return entries;
}
