/** @type {import('semantic-release').GlobalConfig} */
module.exports = {
  branches: ["main", "master", "development"],
  tagFormat: "v${version}",
  plugins: [
    [
      "@semantic-release/commit-analyzer",
      {
        preset: "conventionalcommits",
      },
    ],
    [
      "@semantic-release/release-notes-generator",
      {
        preset: "conventionalcommits",
      },
    ],
    [
      "@semantic-release/npm",
      {
        npmPublish: false,
        pkgRoot: "projects/apollo-angular-resource",
      },
    ],
    [
      "@semantic-release/exec",
      {
        prepareCmd: "npm run build",
        publishCmd:
          "npm publish ./dist/apollo-angular-resource --access public --provenance",
      },
    ],
    [
      "@semantic-release/git",
      {
        assets: ["projects/apollo-angular-resource/package.json"],
        message: "chore(release): ${nextRelease.version} [skip ci]",
      },
    ],
    "@semantic-release/github",
  ],
};
