import app from "./app.js";

const PORT = Number(process.env.PORT || 5000);

const server = app.listen(PORT, () => {
  console.log(`OpsFlow server running on port ${PORT}`);
});

server.on("error", (error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});