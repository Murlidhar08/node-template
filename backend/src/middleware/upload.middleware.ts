import multer from "multer";
import { FILE_UPLOAD_LIMITS } from "../config/constants";

export const uploadSingleFile = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: FILE_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES,
  },
}).single("file");
