Dev server:
 - from the repo root run ./dev.sh, or run `npm run dev:cuf` plus `php -S localhost:3400` in sites/cuf/docs
 - config files (outside doc root) are in sites/cuf/config_cuf and must be in dev mode
 - on linux I use mailhog to catch mail and mariadb for db
 - donations use Stripe Checkout; put the test secret key in config_cuf/stripe_key.php as $stripe_secret_key

Staging:
 - build with STAGING=true
 - Bluehost (and hostgator) have a bug where you can't have a php file (or folder) named 'contact'
    => rename contact.php to con_tac.php on that host
 - the host's server/includes/config_path.php points at that host's config folder

Deploy Instructions:
 - bump version in docs/scripts/version.js so browsers drop the cached bundle
 - run `npm run build:deploy` (prefix with STAGING=true for staging) and enter a zip name
 - the build removes the data folder, the .nojekyll file and config_path.php from the zip
 - the zip is written to releases/
 - upload and extract the zip on the host; the host's own config_path.php is left untouched
