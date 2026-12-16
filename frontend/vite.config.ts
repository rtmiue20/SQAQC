import { createLogger, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_PROXY_TARGET =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.VITE_PROXY_TARGET ?? 'http://localhost:8080';

const customLogger = createLogger();
const defaultLoggerError = customLogger.error.bind(customLogger);
customLogger.error = (msg, options) => {
  if (msg.includes('http proxy error:')) return;
  defaultLoggerError(msg, options);
};

export default defineConfig({
  customLogger,
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: API_PROXY_TARGET,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res) => {
            if ('writeHead' in res && !res.headersSent) {
              res.writeHead(503, {
                'Content-Type': 'application/json; charset=utf-8',
              });
              res.end(
                JSON.stringify({
                  message: `Không thể kết nối Backend Spring Boot (${API_PROXY_TARGET}). Hãy đảm bảo máy chủ backend đang chạy.`,
                })
              );
            }
          });
        },
      },
    },
  },
});
