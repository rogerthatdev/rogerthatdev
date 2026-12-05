export const siteConfig = {
  name: "Roger Martinez",
  role: "Developer Relations Engineer",
  bio: "I'm a jack-of-all-trades developer relations professional with a systems background and a passion for informing and educating developers about the latest Firebase, Cloud and AI things. ",
  email: "roger.that.dev@gmail.com",
  version: "v3.9.3",
  // Segments of the persistent badge at the top of every page. Segments with
  // an `href` render as links.
  statusBadge: [
    { label: "FIREBASE" },
    { label: "CLOUD" },
    { label: "DEVREL", href: "/rel" },
  ] as { label: string; href?: string }[],
  // TODO: point these at your real profiles.
  github: "https://github.com/rogerthatdev",
  linkedin: "https://www.linkedin.com/in/rogermartinez/",
};
