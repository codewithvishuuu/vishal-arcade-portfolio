import profile from "./profile.js";

// Development only: populate layouts with fixtures so they can be checked
// before real details exist. Production builds never import this module.
const { fixtures } = await import("./fixtures.js");
for (const [key, value] of Object.entries(fixtures)) {
  if (key === "music" && profile.music.live) continue;
  if (key === "blogs" || key === "highlights") {
    if (profile[key].length) continue;
    profile[`${key}Fixture`] = true;
  }
  if (key === "skills") {
    if (profile.skills.some((group) => group.items.length)) continue;
    profile.skillsFixture = true;
  }
  if (Array.isArray(value) && profile[key]?.length) continue;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    profile[key] = { ...profile[key], ...value };
  } else {
    profile[key] = value;
  }
}
