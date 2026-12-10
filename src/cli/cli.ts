import { defineCommand } from "citty";

export const cli = defineCommand({
  meta: {
    name: "unvite",
    description: "Universal Vite integration for HTTP servers.",
  },
  subCommands: {
    build: () =>
      import("./commands/build.command.js").then((module) => module.default),
  },
});
