import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function inlineCssPlugin(): Plugin {
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset' || typeof htmlAsset.source !== 'string') return;
      let html = htmlAsset.source;
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (fileName.endsWith('.css') && asset.type === 'asset') {
          const css = typeof asset.source === 'string' ? asset.source : new TextDecoder().decode(asset.source);
          const linkRegex = new RegExp(`<link[^>]*rel=["']stylesheet["'][^>]*href=["']/${fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i');
          if (linkRegex.test(html)) {
            html = html.replace(linkRegex, `<style>${css}</style>`);
            delete bundle[fileName];
          }
        }
      }
      htmlAsset.source = html;
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), inlineCssPlugin()],
  build: {
    // Target modern browsers — eliminates polyfill bloat for ~15% smaller bundles
    target: 'es2020',
    chunkSizeWarningLimit: 600,
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter((dep) => !dep.includes('vendor-pdf') && !dep.includes('vendor-charts'));
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('jspdf') || id.includes('html2canvas')) {
              return 'vendor-pdf';
            }
            if (id.includes('recharts') || id.includes('d3-')) {
              return 'vendor-charts';
            }
            if (id.includes('framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('@supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('react') || id.includes('zustand')) {
              return 'vendor-react';
            }
          }
        }
      }
    }
  },
  // Pre-bundle heavy deps for faster cold dev starts
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'framer-motion',
      'zustand',
      '@supabase/supabase-js',
    ],
  },
})

