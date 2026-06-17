export const logger = {
  info: (msg: string, data?: object) => console.log(`[INFO] ${msg}`, data !== undefined ? data : ''),
  warn: (msg: string, data?: object) => console.warn(`[WARN] ${msg}`, data !== undefined ? data : ''),
  error: (msg: string, data?: object) => console.error(`[ERROR] ${msg}`, data !== undefined ? data : ''),
};
