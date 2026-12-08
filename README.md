# SC Project

A React and Express application for planning projects, estimating workload and preparing documents.

## Development

Install the Node.js version specified in `.nvmrc`, then run:

```sh
npm ci
npm run dev
```

Run `npm test` for the test suite and `npm run build` for a production build.

Document exports that use an Office template require compatible local templates. Export tests that depend on those files are skipped when the templates are absent.
