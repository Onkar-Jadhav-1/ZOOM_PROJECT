import express from "express";
import { createServer } from "node:http";
import { config } from "dotenv";
import { Server } from "socket.io";
import { connectToSocket } from "./controllers/socketManager.js";
import cors from "cors";
import codeRoutes from "./routes/code.routes.js";

config();

const app = express();
const server = createServer(app);
const io = connectToSocket(server);

app.set("port", (process.env.PORT || 8000))
app.use(cors());
app.use(express.json({ limit: "40kb" }));
app.use(express.urlencoded({ limit: "40kb", extended: true }));

// Test route
app.get('/test', (req, res) => {
    res.json({ message: 'Server is working!', timestamp: new Date() });
});

app.use("/api/v1/code", codeRoutes);

server.listen(app.get("port"), () => {
    console.log("✅ Server running on http://localhost:" + app.get("port"));
    console.log("✅ Code compiler ready!");
});