# BartarDigital API

Laravel 12 / PHP 8.2 / MySQL 8 API for commerce, marketplace, notifications, version control and an advanced publishing platform.

## Laravel-native layout

- Migrations: `database/migrations`
- Seeders: `database/seeders`
- Factories: `database/factories`
- Models: `app/Models`
- Controllers: `app/Http/Controllers/Api/V1`
- Form Requests: `app/Http/Requests`
- API Resources: `app/Http/Resources`
- Business use-cases: `app/Actions`, `app/Services`, `app/Queries`

## Install

```bash
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

## Quality

```bash
composer format:check
composer analyse
composer test
composer quality
```

The CMS includes custom content types, hierarchical pages, taxonomies, custom fields, revisions, autosaves, editorial workflow, media library, threaded comments, menus, templates, newsletter data, related content, analytics events, SEO metadata, structured data, redirects, broken-link records, sitemap controls and an internal SEO/readability analyzer.
