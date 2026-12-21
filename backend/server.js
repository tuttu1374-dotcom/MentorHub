const express = require("express");
const cors = require("cors");
const http = require("http");
const crypto = require("crypto");
const { Server } = require("socket.io");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();


const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);



const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:3000"
    ],
    methods: ["GET", "POST"]
  }
});

app.use(cors({
  origin: "http://localhost:3000"
}));

app.use(express.json());



async function authenticateUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Authorization token missing"
      });
    }

    const token = authHeader.split(" ")[1];

    const {
      data: { user },
      error
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({
        error: "Invalid or expired token"
      });
    }

    req.user = user;
    next();

  } catch (error) {
    console.error("Authentication error:", error);

    res.status(500).json({
      error: "Authentication failed"
    });
  }
}

app.get("/", (req, res) => {
  res.json({
    message: "MentorConnect API is running"
  });
});



app.post(
  "/api/sessions",
  authenticateUser,
  async (req, res) => {
    try {
      const {
        student_id,
        title,
        description,
        start_time,
        end_time
      } = req.body;

      if (
        !student_id ||
        !title ||
        !start_time ||
        !end_time
      ) {
        return res.status(400).json({
          error: "Required session details are missing"
        });
      }

      if (
        new Date(end_time) <= new Date(start_time)
      ) {
        return res.status(400).json({
          error: "End time must be after start time"
        });
      }

      const sessionToken = crypto.randomUUID();

      const sessionLink =
        `http://localhost:3000/dashboard/student/join-session?session=${sessionToken}`;

      const { data, error } = await supabaseAdmin
        .from("sessions")
        .insert({
          mentor_id: req.user.id,
          student_id,
          title,
          description: description || "",
          start_time,
          end_time,
          session_token: sessionToken,
          session_link: sessionLink,
          status: "scheduled"
        })
        .select()
        .single();

      if (error) {
        console.error("Create session error:", error);

        return res.status(500).json({
          error: error.message
        });
      }

      res.status(201).json({
        message: "Session scheduled successfully",
        session: data
      });

    } catch (error) {
      console.error("Create session error:", error);

      res.status(500).json({
        error: "Unable to create session"
      });
    }
  }
);


app.post(
  "/api/sessions/join",
  authenticateUser,
  async (req, res) => {
    try {
      const { session_token } = req.body;

      if (!session_token) {
        return res.status(400).json({
          error: "Session token is required"
        });
      }

      const { data: session, error } = await supabaseAdmin
        .from("sessions")
        .select("*")
        .eq("session_token", session_token)
        .single();

      if (error || !session) {
        return res.status(404).json({
          error: "Session not found"
        });
      }

      const isParticipant =
        session.mentor_id === req.user.id ||
        session.student_id === req.user.id;

      if (!isParticipant) {
        return res.status(403).json({
          error: "You are not authorized to join this session"
        });
      }

      if (
        session.status === "completed" ||
        session.status === "rejected"
      ) {
        return res.status(400).json({
          error: "This session is no longer available"
        });
      }

      res.json({
        message: "Session joined successfully",
        session
      });

    } catch (error) {
      console.error("Join session error:", error);

      res.status(500).json({
        error: "Unable to join session"
      });
    }
  }
);



app.post(
  "/api/sessions/:id/start",
  authenticateUser,
  async (req, res) => {
    try {
      const { id } = req.params;

      const { data: session, error: fetchError } =
        await supabaseAdmin
          .from("sessions")
          .select("*")
          .eq("session_id", id)
          .single();

      if (fetchError || !session) {
        return res.status(404).json({
          error: "Session not found"
        });
      }

      if (session.mentor_id !== req.user.id) {
        return res.status(403).json({
          error: "Only the assigned mentor can start the session"
        });
      }

      if (session.status !== "scheduled") {
        return res.status(400).json({
          error: "Only scheduled sessions can be started"
        });
      }

      const { data, error } = await supabaseAdmin
        .from("sessions")
        .update({
          status: "active"
        })
        .eq("session_id", id)
        .eq("status", "scheduled")
        .select()
        .single();

      if (error || !data) {
        return res.status(500).json({
          error: error?.message || "Unable to start session"
        });
      }

      io.to(id).emit("session_status_updated", {
        session_id: id,
        status: "active"
      });

      res.json({
        message: "Session started successfully",
        session: data
      });

    } catch (error) {
      console.error("Start session error:", error);

      res.status(500).json({
        error: "Unable to start session"
      });
    }
  }
);


app.post(
  "/api/sessions/:id/end",
  authenticateUser,
  async (req, res) => {
    try {
      const { id } = req.params;

      const { data: session, error: fetchError } =
        await supabaseAdmin
          .from("sessions")
          .select("*")
          .eq("session_id", id)
          .single();

      if (fetchError || !session) {
        return res.status(404).json({
          error: "Session not found"
        });
      }

      if (session.mentor_id !== req.user.id) {
        return res.status(403).json({
          error: "Only the assigned mentor can end the session"
        });
      }

      if (session.status !== "active") {
        return res.status(400).json({
          error: "Only active sessions can be ended"
        });
      }

  
      const { data, error } = await supabaseAdmin
        .from("sessions")
        .update({
          status: "completed"
        })
        .eq("session_id", id)
        .eq("status", "active")
        .select()
        .single();

      if (error || !data) {
        return res.status(500).json({
          error: error?.message || "Unable to end session"
        });
      }

      io.to(id).emit("session_status_updated", {
        session_id: id,
        status: "completed"
      });

      io.to(id).emit("session_ended", {
            session_id: id,
            message: "Mentor has ended the session."
       });

      res.json({
        message: "Session ended successfully",
        session: data
      });

    } catch (error) {
      console.error("End session error:", error);

      res.status(500).json({
        error: "Unable to end session"
      });
    }
  }
);



app.get(
  "/api/sessions/active",
  authenticateUser,
  async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("sessions")
        .select("*")
        .eq("status", "active")
        .or(
          `mentor_id.eq.${req.user.id},student_id.eq.${req.user.id}`
        );

      if (error) {
        return res.status(500).json({
          error: error.message
        });
      }

      res.json({
        sessions: data || []
      });

    } catch (error) {
      console.error("Active sessions error:", error);

      res.status(500).json({
        error: "Unable to fetch active sessions"
      });
    }
  }
);


// Shared editor state for active sessions
const editorStates = new Map();
// ===============================
// SOCKET.IO
// ===============================

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join_session", async ({ sessionId }) => {
    try {
      if (!sessionId) return;

      const { data: session, error } = await supabaseAdmin
        .from("sessions")
        .select("session_id, mentor_id, student_id, status")
        .eq("session_id", sessionId)
        .single();

      if (error || !session) {
        console.error("Session not found:", error);
        socket.emit("chat_error", {
          message: "Session not found",
        });
        return;
      }

      socket.join(String(session.session_id));
      socket.data.sessionId = String(session.session_id);

      console.log(
        `Socket ${socket.id} joined room ${session.session_id}`
      );

      socket.emit("session_joined", {
        sessionId: String(session.session_id),
      });
         const savedEditor = editorStates.get(
            String(session.session_id)
            );
 
         if (savedEditor) {
            socket.emit("editor_state", savedEditor);
      }
    } catch (error) {
      console.error("Join session error:", error);
    }
  });

  socket.on("send_message", (data) => {
    try {
      const sessionId = String(data?.sessionId || "");
      const message = String(data?.message || "").trim();

      if (!sessionId || !message) return;

      if (socket.data.sessionId !== sessionId) {
        console.log("Message rejected: session mismatch");
        return;
      }

      console.log("Message received:", message);

      socket.to(sessionId).emit("receive_message", {
        message,
        sender: data.sender || "Participant",
      });
    } catch (error) {
      console.error("Send message error:", error);
    }
  });

        socket.on("code_update", (data) => {
           const sessionId = String(data?.sessionId || "");

          if ( !sessionId || socket.data.sessionId !== sessionId ||
      typeof data.code !== "string"
      ) {
       return;
    }

        const editorState = {
         code: data.code,
         language:
         data.language === "python"
        ? "python"
        : "javascript",
       };

  editorStates.set(sessionId, editorState);

  socket.to(sessionId).emit("editor_state", editorState);
});
  // ===============================
  // WEBRTC SIGNALING
  // ===============================

  socket.on("peer_ready", ({ sessionId }) => {
    const room = String(sessionId || "");

    if (!room || socket.data.sessionId !== room) return;

    io.to(room).emit("peer_ready", {
      socketId: socket.id,
    });

    console.log("Peer ready:", socket.id);
  });

  socket.on("webrtc_offer", ({ sessionId, offer }) => {
    const room = String(sessionId || "");

    if (!room || socket.data.sessionId !== room || !offer) return;

    socket.to(room).emit("webrtc_offer", {
      offer,
      from: socket.id,
    });

    console.log("WebRTC offer sent");
  });

  socket.on("webrtc_answer", ({ sessionId, answer }) => {
    const room = String(sessionId || "");

    if (!room || socket.data.sessionId !== room || !answer) return;

    socket.to(room).emit("webrtc_answer", {
      answer,
      from: socket.id,
    });

    console.log("WebRTC answer sent");
  });

  socket.on("webrtc_ice_candidate", ({ sessionId, candidate }) => {
    const room = String(sessionId || "");

    if (!room || socket.data.sessionId !== room || !candidate) return;

    socket.to(room).emit("webrtc_ice_candidate", {
      candidate,
      from: socket.id,
    });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// ===============================
// START SERVER
// ===============================

const PORT = process.env.PORT || process.env.port || 5000;

server.listen(PORT, () => {
  console.log(`MentorConnect backend running on port ${PORT}`);
});