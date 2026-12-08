# Jeeves Hiked the PCT

Static website for my trail journal, located at [www.jeeveshikedthepct.com](https://www.jeeveshikedthepct.com).

## Local development

Use Node.js 24. Install dependencies with `npm ci` and run `npm run dev`.

```sh
npx playwright install chromium
npm run check
npm run lint
npm test
npm run build
npm run preview
```

The static deploy output is `build/`. Chapter prose and photo references live in
`src/routes/chapters/`; Prettier leaves those files untouched.
