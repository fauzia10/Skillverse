import localtunnel from "localtunnel";

async function startTunnel() {
  try {
    const tunnel = await localtunnel({ port: 5174 });
    console.log("==========================================");
    console.log("🚀 PUBLIC TUNNEL URL: " + tunnel.url);
    console.log("==========================================");

    tunnel.on("close", () => {
      console.log("Tunnel closed, restarting...");
      setTimeout(startTunnel, 3000);
    });

    tunnel.on("error", (err) => {
      console.error("Tunnel error:", err);
    });
  } catch (err) {
    console.error("Failed to start tunnel:", err);
  }
}

startTunnel();
