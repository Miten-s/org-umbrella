# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config({
  extends: [
    // Remove ...tseslint.configs.recommended and replace with this
    ...tseslint.configs.recommendedTypeChecked,
    // Alternatively, use this for stricter rules
    ...tseslint.configs.strictTypeChecked,
    // Optionally, add this for stylistic rules
    ...tseslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    // other options...
    parserOptions: {
      project: ['./tsconfig.node.json', './tsconfig.app.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
})
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default tseslint.config({
  plugins: {
    // Add the react-x and react-dom plugins
    'react-x': reactX,
    'react-dom': reactDom,
  },
  rules: {
    // other rules...
    // Enable its recommended typescript rules
    ...reactX.configs['recommended-typescript'].rules,
    ...reactDom.configs.recommended.rules,
  },
})
```

### update new text translation

Use this text to ask openAI to generate with specific format then put into translations.json

  pls translate to en, ar, es, fr, hi gu, ta, te, mr, into format like below in 1 json
  {
  "en": {
  "newText": "New Value",
  },
  }
Copy result to translations.json
then run "node updateTranslations.js" to update translation to respective translation files

## EC2 deployment

The Frontend CI/CD workflow builds the SPA and uploads it to EC2. Host Nginx
serves the active build at `/var/www/lmis/current` and forwards the API and
upload routes to the Compose services on loopback ports 9000–9002. The first
frontend deployment installs Nginx if needed. The EC2 deployment user needs
Docker access and non-interactive sudo for Nginx installation and activation.

Production Compose runs four containers. The three APIs are capped at
200 MiB each by default. PostgreSQL has no container memory limit and shares
the host's remaining RAM with Ubuntu, Docker, and Nginx. Check available host
memory before starting the stack, and run migrations one service at a time
before starting the APIs because each migration can start an extra container.

Production disables Redis. Reads bypass its caches, and GxP and LIMS resolve
permissions from the backend without a cached fallback when it is unavailable.
After upgrading an existing stack, stop any Redis container left over from the
previous Compose configuration. `docker-compose.yml` lists the memory overrides.
