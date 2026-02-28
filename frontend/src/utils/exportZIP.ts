import type { DocumentMetadata } from '../backend';

export async function exportToZIP(
  documents: DocumentMetadata[],
  filename = 'documents.zip',
  onProgress?: (current: number, total: number) => void
) {
  const files: { name: string; data: Uint8Array }[] = [];

  for (let i = 0; i < documents.length; i++) {
    const doc = documents[i];
    onProgress?.(i, documents.length);
    try {
      // Use the first blob in the fileBlobs array (new schema)
      const firstBlob = doc.fileBlobs?.[0];
      if (!firstBlob) continue;
      const bytes = await firstBlob.getBytes();
      files.push({
        name: `${doc.invoiceNumber || doc.id}.pdf`,
        data: new Uint8Array(bytes.buffer as ArrayBuffer),
      });
    } catch (err) {
      console.warn(`Failed to fetch file for document ${doc.id}:`, err);
    }
  }

  onProgress?.(documents.length, documents.length);

  if (files.length === 0) {
    throw new Error('No files could be downloaded');
  }

  const zipBytes = buildZip(files);
  const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildZip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localHeaders: Uint8Array[] = [];
  const centralHeaders: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const crc = crc32(file.data);
    const size = file.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localHeaders.push(localHeader);
    localHeaders.push(file.data);
    centralHeaders.push(centralHeader);
    offset += localHeader.length + file.data.length;
  }

  const centralDirSize = centralHeaders.reduce((s, h) => s + h.length, 0);

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize =
    localHeaders.reduce((s, h) => s + h.length, 0) +
    centralDirSize +
    eocd.length;

  const result = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of localHeaders) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralHeaders) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  result.set(eocd, pos);
  return result;
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
