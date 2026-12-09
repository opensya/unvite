import { createServer } from "node:http";
import { plugin } from "../../src/plugins/node/node.plugin.js";

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");

  if (url.pathname === "/api/health") {
    res.writeHead(200, {
      "Content-Type": "application/json",
    });

    res.end(
      JSON.stringify({
        status: "ok",
      }),
    );

    return;
  }

  void plugin(req, res, (error) => {
    if (error) {
      console.error(error);

      if (res.headersSent) {
        res.destroy();
        return;
      }

      res.statusCode = 500;
      res.end("Internal Server Error");

      return;
    }

    res.statusCode = 404;
    res.end("Not Found");
  });
});

// attachServer(server);

server.listen(3000, () => {
  console.log("http://localhost:3000");
});
