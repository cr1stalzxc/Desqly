import * as dotenv from "dotenv";
import { httpServer } from "./server.js";
import { printConnectionInfo } from "./network.js";

dotenv.config()

const PORT = process.env.PORT || 3000
httpServer.listen(PORT, '0.0.0.0', () => {
    printConnectionInfo(PORT)
})