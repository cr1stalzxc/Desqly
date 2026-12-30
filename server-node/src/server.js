import http from "node:http"
import express from "express"
import {Server} from "socket.io";

let agentSocket = null
const app = express()

export const httpServer = http.createServer(app)
const io = new Server(httpServer, {cors: {origin: '*'}})