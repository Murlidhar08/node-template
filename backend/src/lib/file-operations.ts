import fs from "node:fs";
import path from "node:path";

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");

export const ensureDir = (dirPath: string) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true, mode: 0o775 });
  }
};

export const getAbsolutePath = (relativePath: string): string => {
  if (typeof relativePath !== "string" || relativePath.includes("\0")) {
    throw new Error("Access denied: Invalid file path");
  }

  const normalized = path.normalize(relativePath).replace(/^[/\\]+/, "");
  let safePath = normalized;
  if (/^uploads(?:[/\\]|$)/i.test(safePath)) {
    safePath = safePath.slice(7).replace(/^[/\\]+/, "");
  }

  const resolvedPath = path.resolve(UPLOAD_ROOT, safePath);
  const realRoot = fs.existsSync(UPLOAD_ROOT) ? fs.realpathSync(UPLOAD_ROOT) : UPLOAD_ROOT;
  const rootWithSep = realRoot.endsWith(path.sep) ? realRoot : `${realRoot}${path.sep}`;
  const resolvedWithSep = UPLOAD_ROOT.endsWith(path.sep) ? UPLOAD_ROOT : `${UPLOAD_ROOT}${path.sep}`;

  if (resolvedPath !== UPLOAD_ROOT && !resolvedPath.startsWith(resolvedWithSep)) {
    throw new Error("Access denied: Invalid file path traversal attempt");
  }

  let checkTarget = resolvedPath;
  while (checkTarget !== UPLOAD_ROOT && !fs.existsSync(checkTarget)) {
    const parent = path.dirname(checkTarget);
    if (parent === checkTarget) break;
    checkTarget = parent;
  }
  if (fs.existsSync(checkTarget)) {
    const realTarget = fs.realpathSync(checkTarget);
    if (realTarget !== realRoot && !realTarget.startsWith(rootWithSep)) {
      throw new Error("Access denied: Symlink escapes upload root");
    }
  }

  return resolvedPath;
};

export const getRelativePath = (absolutePath: string) => {
  return path.relative(UPLOAD_ROOT, absolutePath).replace(/\\/g, "/");
};

export function validateMagicBytes(buffer: Buffer, extension: string): boolean {
  const ext = extension.toLowerCase().replace(/^\./, "");
  if (buffer.length < 4) return false;

  switch (ext) {
    case "png":
      return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    case "jpg":
    case "jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "webp":
      if (buffer.length < 12) return false;
      return (
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
      );
    case "gif":
      return buffer.toString("ascii", 0, 4) === "GIF8";
    case "pdf":
      return buffer.toString("ascii", 0, 4) === "%PDF";
    default:
      return false;
  }
}

export const uploadFileBuffer = async (
  buffer: Buffer,
  originalName: string,
  destinationDir: string,
  fileName?: string
): Promise<string> => {
  const rawFileName = fileName || `${Date.now()}-${originalName.replace(/\s+/g, "_")}`;

  if (rawFileName.includes("/") || rawFileName.includes("\\") || rawFileName.includes("..")) {
    throw new Error("Invalid file name: cannot contain path separators or parent directory references");
  }

  const safeFileName = path.basename(rawFileName);
  if (!safeFileName || safeFileName === "." || safeFileName === "..") {
    throw new Error("Invalid file name");
  }

  const absoluteDir = getAbsolutePath(destinationDir);
  ensureDir(absoluteDir);

  const absolutePath = path.resolve(absoluteDir, safeFileName);
  const rootWithSep = UPLOAD_ROOT.endsWith(path.sep) ? UPLOAD_ROOT : `${UPLOAD_ROOT}${path.sep}`;

  if (!absolutePath.startsWith(rootWithSep) || path.dirname(absolutePath) !== absoluteDir) {
    throw new Error("Access denied: Invalid file path traversal attempt");
  }

  fs.writeFileSync(absolutePath, buffer);
  return getRelativePath(absolutePath);
};

export const deleteFile = async (relativePath: string) => {
  const absolutePath = getAbsolutePath(relativePath);
  if (fs.existsSync(absolutePath)) {
    fs.unlinkSync(absolutePath);
    return true;
  }
  return false;
};

export const moveFile = async (
  sourcePath: string,
  destinationDir: string,
  newFileName?: string
): Promise<string> => {
  const sourceAbs = getAbsolutePath(sourcePath);
  if (!fs.existsSync(sourceAbs)) {
    throw new Error(`Source file not found: ${sourcePath}`);
  }

  const rawFileName = newFileName || path.basename(sourceAbs);
  if (rawFileName.includes("/") || rawFileName.includes("\\") || rawFileName.includes("..")) {
    throw new Error("Invalid destination file name: cannot contain path separators or parent directory references");
  }

  const safeFileName = path.basename(rawFileName);
  if (!safeFileName || safeFileName === "." || safeFileName === "..") {
    throw new Error("Invalid destination file name");
  }

  const destAbsDir = getAbsolutePath(destinationDir);
  ensureDir(destAbsDir);

  const destAbs = path.resolve(destAbsDir, safeFileName);
  const rootWithSep = UPLOAD_ROOT.endsWith(path.sep) ? UPLOAD_ROOT : `${UPLOAD_ROOT}${path.sep}`;

  if (!destAbs.startsWith(rootWithSep) || path.dirname(destAbs) !== destAbsDir) {
    throw new Error("Access denied: Invalid file path traversal attempt");
  }

  fs.renameSync(sourceAbs, destAbs);
  return getRelativePath(destAbs);
};

export const deleteDirectory = async (relativePath: string) => {
  const absolutePath = getAbsolutePath(relativePath);
  if (fs.existsSync(absolutePath)) {
    fs.rmSync(absolutePath, { recursive: true, force: true });
    return true;
  }
  return false;
};

export const listDirectoryContents = async (relativePath: string = "") => {
  const absolutePath = getAbsolutePath(relativePath);
  if (!fs.existsSync(absolutePath)) return [];

  const items = fs.readdirSync(absolutePath, { withFileTypes: true });
  return items.map((item) => {
    const itemPath = path.join(relativePath, item.name).replace(/\\/g, "/");
    const stats = fs.statSync(path.join(absolutePath, item.name));

    return {
      name: item.name,
      path: itemPath,
      isDir: item.isDirectory(),
      size: stats.size,
      updatedAt: stats.mtime,
      extension: item.isFile() ? path.extname(item.name).toLowerCase() : "",
    };
  });
};

export const renameItem = async (oldRelativePath: string, newName: string) => {
  if (newName.includes("/") || newName.includes("\\") || newName.includes("..")) {
    throw new Error("Invalid name: cannot contain path separators or parent directory references");
  }

  const safeName = path.basename(newName);
  if (!safeName || safeName === "." || safeName === "..") {
    throw new Error("Invalid name");
  }

  const oldAbsPath = getAbsolutePath(oldRelativePath);
  if (!fs.existsSync(oldAbsPath)) throw new Error("Item not found");

  const parentDir = path.dirname(oldAbsPath);
  const newAbsPath = path.resolve(parentDir, safeName);
  const rootWithSep = UPLOAD_ROOT.endsWith(path.sep) ? UPLOAD_ROOT : `${UPLOAD_ROOT}${path.sep}`;

  if (!newAbsPath.startsWith(rootWithSep) || path.dirname(newAbsPath) !== parentDir) {
    throw new Error("Invalid destination path");
  }

  fs.renameSync(oldAbsPath, newAbsPath);
  return getRelativePath(newAbsPath);
};
