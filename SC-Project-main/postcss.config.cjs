// Scale the app's existing pixel type sizes without scaling icons or layout dimensions.
module.exports = {
  plugins: [{
    postcssPlugin: 'sc-text-size',
    Declaration: {
      'font-size'(decl) {
        if (!decl.source?.input.file?.includes('/src/')) return;
        const match = decl.value.match(/^([\d.]+)px$/);
        if (match && Number(match[1]) > 0) {
          decl.value = 'calc(' + decl.value + ' * var(--sc-text-scale, 1))';
        }
      }
    }
  }]
};
