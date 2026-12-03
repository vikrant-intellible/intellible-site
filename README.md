# Intellible website

A hand-written static site: the home page plus guide, comparison and reference pages, each in its own folder with an index.html. No build step.

The home page is index.html at the top level, with styles.css, main.js, lenis.min.js, analytics.js, the fonts, the images and the film beside it. Every other page lives at /folder-name/index.html, and sitemap.xml and llms.txt list them.

## Hosting

Connected to Vercel. In Vercel: Add New, then Project, import this repo, leave every setting as it is (Framework preset: Other) and press Deploy. Every push to main updates the live site.

## Get in touch form

The Get in touch button sends submissions through Web3Forms to vikrant@intellible.io. The access key lives in index.html (field access_key).
