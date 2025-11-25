import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  publicDir: 'public',
  
  // Serve additional static files
  assetsInclude: ['**/*.html'],

  server: {
    host: '0.0.0.0', // Changed back to allow all network interfaces
    port: 3000,
    proxy: {
      "/api": {
        target: process.env.VITE_API_URL || "http://localhost:3001",
        changeOrigin: true,
        secure: false,
        ws: true,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.error('proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            // console.log('Sending Request:', req.method, req.url);
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            // console.log('Received Response:', proxyRes.statusCode, req.url);
          });
        }
      },
      '/home': {
        target: process.env.VITE_API_URL || "http://localhost:3001",
        changeOrigin: true,
        secure: false,
        ws: true,
        rewrite: path => path.replace(/^\/home/, ''), // Strip /home before forwarding
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.error('Proxy error:', err);
          });

          proxy.on('proxyReq', (proxyReq, req, _res) => {
            // console.log('Sending Request:', req.method, req.url);
          });

          proxy.on('proxyRes', (proxyRes, req, _res) => {
            // console.log('Received Response:', proxyRes.statusCode, req.url);
          });
        }
      }

      // ,
      // "/chat-stream": {
      //   target: "http://172.31.6.49:5000",
      //   changeOrigin: true,
      //   secure: false,
      //   ws: true
      // }
    },
  },
})
