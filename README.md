# Website: Musikverein Wollbach
[![Build State](https://github.com/Tiliavir/mvw-website/workflows/CI/badge.svg)](https://github.com/Tiliavir/mvw-website/actions)

## Prerequisites
[Install the extended / SCSS version of Hugo](https://gohugo.io/getting-started/installing/).

If you are on Ubuntu, download and install from [gohugoio releases on GitHub](https://github.com/gohugoio/hugo/releases/).
Take the latest `hugo_extended_*_Linux-64bit.deb` package.

The SCSS is compiled with [Dart Sass](https://gohugo.io/functions/css/sass/#dart-sass), which must be on your `PATH`
(e.g. `sudo snap install dart-sass`, or the standalone release from [sass/dart-sass](https://github.com/sass/dart-sass/releases)).

## Debug / Test Build
```bash
hugo serve
```

## Deploy
Bump the `version` in `package.json` (`YY.MM.DD`) in the PR. On merge to `main`, CI deploys the site and tags
the version, if that tag doesn't exist yet. Never push tags by hand.

## Best Practices
### Add images
To reduce image size, and to get rid of exif info
```bash
$ mogrify -format webp -strip -auto-orient -resize 2000x2000 -quality 80 **/*.{jpg,jpeg,png}
```
