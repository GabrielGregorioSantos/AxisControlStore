import { createApp } from "./app";
import { env } from "./config/env";

const app = createApp();

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(
    `\n🚀 AxisControl API rodando em http://localhost:${env.port}\n   Ambiente: ${env.nodeEnv}\n`
  );
});
