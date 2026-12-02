import { defineConfig } from 'vite';
import {
  renderLessons,
  renderFilters,
  renderFaculty,
  renderStudents,
  renderInstrumentOptions,
  renderSchema,
  faculty,
} from './src/content.js';

// Renders the content from src/content.js straight into index.html,
// so the site is static HTML first and three.js is a progressive layer.
const staticContent = () => ({
  name: 'atkins-static-content',
  transformIndexHtml(html) {
    return html
      .replace('<!--@lessons-->', renderLessons())
      .replace('<!--@filters-->', renderFilters())
      .replace('<!--@faculty-->', renderFaculty())
      .replace('<!--@students-->', renderStudents())
      .replace('<!--@instruments-->', renderInstrumentOptions())
      .replace('<!--@schema-->', renderSchema())
      .replace('<!--@facultyCount-->', String(faculty.length))
      .replaceAll('<!--@year-->', String(new Date().getFullYear()));
  },
});

export default defineConfig({
  plugins: [staticContent()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
  },
});
