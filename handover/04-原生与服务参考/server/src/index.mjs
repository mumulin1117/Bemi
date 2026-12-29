import { createTunedServer } from "./server.mjs";
const app = createTunedServer({
  dataFile: process.env.DATA_FILE ?? "./data/tuned.json",
  enrollmentKey: process.env.ENROLLMENT_KEY ?? "",
});
const port = Number(process.env.PORT ?? 8787),
  host = process.env.HOST ?? "127.0.0.1";
app.server.listen(port, host, () =>
  console.log(
    `Tuned voice server listening on ${host}:${port}. Audio is not recorded.`,
  ),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, async () => {
    await app.close();
    process.exit(0);
  });
