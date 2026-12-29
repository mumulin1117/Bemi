import { createTunedServer } from "../src/server.mjs";
import { once } from "node:events";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const app = createTunedServer();
try {
  app.server.listen(0, "127.0.0.1");
  await once(app.server, "listening");
  const { stdout } = await promisify(execFile)(
    process.argv[2],
    [`http://127.0.0.1:${app.server.address().port}`],
    { timeout: 20000 },
  );
  console.log(stdout.trim());
} finally {
  await app.close();
}
