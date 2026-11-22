export const ROUTES = {
  home: { hash: "h0m3", section: "home" },
  about: { hash: "a8t1", section: "about" },
  tracks: { hash: "t4k2", section: "tracks" },
  schedule: { hash: "s9c3", section: "schedule" },
  prizes: { hash: "p2r6", section: "prizes" },
  mentors: { hash: "m7n4", section: "mentors" },
  sponsors: { hash: "s5p8", section: "sponsors" },
  admin: { hash: "ad7m2" },
};

export const HASH_TO_SECTION = Object.fromEntries(
  Object.values(ROUTES)
    .filter((route) => route.section)
    .map((route) => [route.hash, route.section])
);

export const ADMIN_HASH = ROUTES.admin.hash;
