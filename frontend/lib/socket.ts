import { io } from "socket.io-client";


export const socket = io("https://mentorhub-x4dj.onrender.com",  {
     autoConnect : false,
     transports: ["websocket"],
});