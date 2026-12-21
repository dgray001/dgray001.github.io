# Nonprofit sites monorepo

Static-frontend + PHP-backend sites for affiliated nonprofits, sharing one library.

- **CUF** (`sites/cuf/`): Catholics United for the Faith.
- **SJF** (`sites/sjf/`): The St. Joseph Foundation.
- **`core/`**: shared library, frontend in `core/src` and PHP in `core/server`.

`Issues.md` lists known CUF code-review findings.

## Build / run a site

From the repo root:

```
npm run dev:<site>     # webpack dev server, proxies /server to the site's PHP server
npm run build:<site>   # prod bundles -> sites/<site>/docs/dist
npm run check          # prettier, tsc and eslint for core and both sites
```

`./dev.sh` starts the whole local stack: MariaDB, a mail catcher, a PHP server per site and the
webpack dev servers.

Local secrets live in the gitignored `sites/<site>/config_<site>/` folder.

Each site's `build.sh` zips `docs/` into `releases/` for upload to InMotion. Set `STAGING=true`
for a staging build.
