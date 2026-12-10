const app = require("./app");

const port = 3000;
app.listen({ port: port, hostname: "0.0.0.0" }, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on port ${port}`);
});
