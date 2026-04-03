const app = require("../app");
const { closeDatabase, initializeDatabase } = require("../db");

async function run() {
  await initializeDatabase();
  const server = app.listen(0);
  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Failed to acquire dynamic port for smoke test.");
  }

  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const healthResponse = await fetch(`${baseUrl}/health`);
    const summaryResponse = await fetch(`${baseUrl}/dashboard/summary`, {
      headers: { "x-user-id": "1" }
    });
    const recordsResponse = await fetch(`${baseUrl}/records?page=1&limit=2`, {
      headers: { "x-user-id": "2" }
    });
    const viewerDeniedResponse = await fetch(`${baseUrl}/records`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-user-id": "1"
      },
      body: JSON.stringify({
        amount: 99,
        type: "expense",
        category: "Test",
        recordDate: "2026-04-02"
      })
    });

    if (!healthResponse.ok) {
      throw new Error(`Health endpoint failed with ${healthResponse.status}`);
    }

    if (!summaryResponse.ok) {
      throw new Error(`Summary endpoint failed with ${summaryResponse.status}`);
    }

    if (!recordsResponse.ok) {
      throw new Error(`Records endpoint failed with ${recordsResponse.status}`);
    }

    if (viewerDeniedResponse.status !== 403) {
      throw new Error(`Expected viewer write denial to return 403, received ${viewerDeniedResponse.status}`);
    }

    console.log("Smoke test passed.");
  } finally {
    server.close();
    await closeDatabase();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
