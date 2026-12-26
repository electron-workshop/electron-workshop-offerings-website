// Notes for one Sunday check-in: src/initiatives/sprints/notes/YYYY-MM-DD.md
// becomes /initiatives/sprints/notes/YYYY-MM-DD/, and its button on the
// Sprints page turns into a link. Front matter is optional.
const fmt = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-AU", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

module.exports = {
  layout: "sprint-note.njk",
  permalink: "/initiatives/sprints/notes/{{ page.fileSlug }}/",
  eleventyComputed: {
    title: (data) => data.title || `Check-in notes — ${fmt(data.page.fileSlug)}`,
    description: (data) => data.description || `Notes from the Electron Workshop weekly check-in, ${fmt(data.page.fileSlug)}`,
  },
};
