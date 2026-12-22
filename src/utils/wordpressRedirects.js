// Permanent redirects from the old WordPress orcasound.net URL patterns to
// this site's pages (#518). They matter once this site takes over the
// orcasound.net domain, and work on any host before that.
//
// Only patterns whose pages all exist here are listed. WordPress pages, and
// tags or categories with no page here, are decided separately in #518.
//
// WordPress URLs end in "/". Next.js removes a trailing slash with its own
// redirect before these rules run, so each rule only needs the form without it.
const rule = (source, destination) => ({
  source,
  destination,
  permanent: true,
})

module.exports = [
  // Blog posts: /2026/09/10/<slug>/ -> /blog/<slug>
  rule('/:year(\\d{4})/:month(\\d{2})/:day(\\d{2})/:slug', '/blog/:slug'),
  // Author archives
  rule('/author/:name', '/blog/author/:name'),
  // Portfolio pages, migrated to /projects (#472)
  rule('/portfolio/:slug', '/projects/:slug'),
  // Tag and category archives. Categories can be nested
  // (/category/projects/gsoc/); the last part is the tag.
  rule('/tag/:tag', '/blog/tag/:tag'),
  rule('/category/:parent/:cat', '/blog/tag/:cat'),
  rule('/category/:cat', '/blog/tag/:cat'),
  // Project categories
  rule('/project-type/:type', '/projects/category/:type'),
]
