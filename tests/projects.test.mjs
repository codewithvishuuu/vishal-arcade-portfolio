import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import profile from "../frontend/src/data/profile.js";

const publicDir = fileURLToPath(new URL("../frontend/public/", import.meta.url));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const expectedRepos = [
  "polite-chaos-motionLab",
  "velour-modern-fashion",
  "nexus-game-vault",
  "editorial-studio",
];

test("project archive contains only the real repos with local previews and real links", () => {
  assert.equal(profile.projects.length, expectedRepos.length);
  assert.deepEqual(
    [...profile.projects.map((project) => project.repoUrl.split("/").pop())].sort(),
    [...expectedRepos].sort(),
  );

  for (const project of profile.projects) {
    assert.match(project.repoUrl, /^https:\/\/github\.com\/codewithvishuuu\//, `${project.id} GitHub URL`);
    assert.notEqual(project.liveUrl, "https://example.com", `${project.id} live URL`);
    assert.match(project.liveUrl, /^https:\/\/[^/]+\.vercel\.app\/?$/, `${project.id} live URL`);
    assert.equal(project.status, "Live", project.id);
    assert.ok(project.description?.trim(), `${project.id} needs a description`);
    assert.doesNotMatch(project.description, /sample project|development fixture/i, project.id);
    assert.ok(project.stack?.length >= 4, `${project.id} needs a real stack`);
    assert.match(project.image, /^\/projects\/[a-z0-9-]+\.webp$/, `${project.id} preview`);
    const asset = join(publicDir, project.image.replace(/^\//, ""));
    assert.ok(existsSync(asset) && statSync(asset).size > 10_000, `${project.id} preview missing or too small`);
    assert.ok(project.palette?.length >= 5, `${project.id} needs a hover palette`);
  }

  const patterns = profile.projects.map((project) => project.hoverPattern);
  assert.equal(new Set(patterns).size, patterns.length, "each project should have its own hover pattern");
});

test("fake development fixture projects cannot leak into production or dev mode", () => {
  const profileSource = read("frontend/src/data/profile.js");
  const fixturesSource = read("frontend/src/data/fixtures.js");
  const fakeNames = ["Field Notes", "Brutus", "WebScope", "Ciphera", "Archive Five", "Verlux", "Verivox", "Harvest"];
  for (const name of fakeNames) {
    assert.doesNotMatch(profileSource, new RegExp(`name:\\s*"${name}"`), `profile still has ${name}`);
  }
  assert.doesNotMatch(profileSource, /example\.com/, "profile must not contain example.com links");
  assert.doesNotMatch(fixturesSource, /\bprojects\s*:/, "dev fixtures must not define replacement projects");
  assert.doesNotMatch(fixturesSource, /github\.com\/example\//, "dev fixtures must not define fake repos");
});
