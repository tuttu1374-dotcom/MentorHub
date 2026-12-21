"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import Editor from "@monaco-editor/react";
import { io, Socket } from "socket.io-client";
import { supabase } from "@/lib/supabase";
import {
  Play,
  Trash2,
  Download,
  Code2,
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Wifi,
  WifiOff,
  Terminal,
  UserRound,
} from "lucide-react";

type Language = "javascript" | "python";

type Message = {
  message_id: string;
  session_id: string;
  sender_id: string;
  message_text: string;
  message_type: string;
  created_at: string;
};

interface PyodideRuntime {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: {
    batched: (text: string) => void;
  }) => void;
  setStderr: (options: {
    batched: (text: string) => void;
  }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (options: {
      indexURL: string;
    }) => Promise<PyodideRuntime>;
  }
}

const PYODIDE_URL =
  "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";

const samples: Record<Language, string> = {
  javascript: `// Welcome to MentorHub

function greet(name) {
  return "Hello, " + name;
}

console.log(greet("MentorHub"));`,

  python: `# Welcome to MentorHub

def greet(name):
    return "Hello, " + name

print(greet("MentorHub"))`,
};

function LiveSessionContent() {
   const router = useRouter();
  const searchParams = useSearchParams();
  const sessionToken = searchParams.get("session");
   
  const [session, setSession] = useState<any>(null);

  const [userId, setUserId] = useState("");
  const [userRole, setUserRole] = useState("");
  const [mentorName, setMentorName] = useState("");
  const [studentName, setStudentName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  const [language, setLanguage] =
    useState<Language>("javascript");
  const [code, setCode] = useState(samples.javascript);
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);

 
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);

  
  const [connected, setConnected] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [callStatus, setCallStatus] = useState(
    "Waiting for participant..."
  );
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);

  const socketRef = useRef<Socket | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef =
    useRef<RTCIceCandidateInit[]>([]);
  const sessionIdRef = useRef("");
  useEffect(() => {
  const video = localVideoRef.current;
  const stream = localStreamRef.current;

     if (video && stream) {
        video.srcObject = stream;

       video.play().catch((error) => {
       console.error("Local video play error:", error);
      });
   }
   }, [videoReady]);

  const pyodideRef = useRef<PyodideRuntime | null>(null);
  const scriptPromise = useRef<Promise<void> | null>(null);

  const loadPython = async () => {
    if (!window.loadPyodide) {
      if (!scriptPromise.current) {
        scriptPromise.current = new Promise<void>(
          (resolve, reject) => {
            const script = document.createElement("script");
            script.src = PYODIDE_URL + "pyodide.js";
            script.async = true;

            script.onload = () => resolve();
            script.onerror = () => {
              scriptPromise.current = null;
              reject(
                new Error(
                  "Python engine load nahi hua. Internet check karein."
                )
              );
            };

            document.head.appendChild(script);
          }
        );
      }

      await scriptPromise.current;
    }

    if (!pyodideRef.current) {
      if (!window.loadPyodide) {
        throw new Error("Python engine initialize nahi hua.");
      }

      pyodideRef.current = await window.loadPyodide({
        indexURL: PYODIDE_URL,
      });
    }

    return pyodideRef.current;
  };

  
  async function runCode() {
    setRunning(true);
    setOutput("Running code...");

    try {
      if (language === "javascript") {
        const logs: string[] = [];

        const safeConsole = {
          log: (...args: unknown[]) =>
            logs.push(args.map(String).join(" ")),
          error: (...args: unknown[]) =>
            logs.push("Error: " + args.map(String).join(" ")),
          warn: (...args: unknown[]) =>
            logs.push("Warning: " + args.map(String).join(" ")),
        };

        const execute = new Function(
          "console",
          `"use strict";\n${code}`
        );

        execute(safeConsole);

        setOutput(
          logs.join("\n") ||
            "Code executed successfully. No output."
        );
      } else {
        const pyodide = await loadPython();
        const pythonLogs: string[] = [];

        pyodide.setStdout({
          batched: (text: string) => pythonLogs.push(text),
        });

        pyodide.setStderr({
          batched: (text: string) => pythonLogs.push(text),
        });

        await pyodide.runPythonAsync(code);

        setOutput(
          pythonLogs.join("\n") ||
            "Python code executed successfully. No output."
        );
      }
    } catch (err) {
      setOutput(
        err instanceof Error
          ? err.message
          : "Code execution failed."
      );
    } finally {
      setRunning(false);
    }
  }

  function handleCodeChange(value: string | undefined) {
    const updatedCode = value ?? "";
    setCode(updatedCode);

    if (sessionIdRef.current) {
      socketRef.current?.emit("code_update", {
        sessionId: sessionIdRef.current,
        code: updatedCode,
        language,
      });
    }
  }

  function changeLanguage(nextLanguage: Language) {
    setLanguage(nextLanguage);
    setCode(samples[nextLanguage]);
    setOutput("");

    if (sessionIdRef.current) {
      socketRef.current?.emit("code_update", {
        sessionId: sessionIdRef.current,
        code: samples[nextLanguage],
        language: nextLanguage,
      });
    }
  }

  function downloadCode() {
    const extension =
      language === "javascript" ? "js" : "py";

    const blob = new Blob([code], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `mentorhub-code.${extension}`;
    link.click();

    URL.revokeObjectURL(url);
  }

  
  useEffect(() => {
    let cancelled = false;
    let socket: Socket | null = null;

    async function startSession() {
      try {
        if (!sessionToken) {
          throw new Error("Session link is missing.");
        }

        const { data: authData, error: authError } =
          await supabase.auth.getSession();

        if (
          authError ||
          !authData.session?.access_token ||
          !authData.session.user
        ) {
          throw new Error("Please login first.");
        }

        const currentUserId = authData.session.user.id;
        setUserId(currentUserId);
       const { data: profile, error: profileError } = await supabase
              .from("users")
               .select("role")
                .eq("user_id", currentUserId)
                 .single();

      if (profileError || !profile?.role) {
            console.error("Role fetch error:", profileError);
           throw new Error("Unable to identify user role.");
           }

          setUserRole(profile.role.toLowerCase());
          
        const response = await fetch(
          "https://mentorhub-x4dj.onrender.com/api/sessions/join",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authData.session.access_token}`,
            },
            body: JSON.stringify({
              session_token: sessionToken,
            }),
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to join session."
          );
        }

        if (result.session.status !== "active") {
          throw new Error(
            "Your mentor has not started this session yet."
          );
        }

        if (cancelled) return;

        const currentSession = result.session;
        const currentSessionId = String(
          currentSession.session_id
        );

        sessionIdRef.current = currentSessionId;
        setSession(currentSession);
        const { data: names, error: namesError } = await supabase
              .from("profiles")
                .select("user_id, full_name")
                 .in("user_id", [
              currentSession.mentor_id,
              currentSession.student_id,
         ]);

        if (namesError) {
            console.error("Names fetch error:", namesError);
          } else {
               console.log("Fetched profiles:", names);
           const mentor = names?.find(
              (profile) => profile.user_id === currentSession.mentor_id
                  );

               const student = names?.find(
            (profile) => profile.user_id === currentSession.student_id
              );

                    setMentorName(mentor?.full_name || "Mentor");
                   setStudentName(student?.full_name || "Student");
                 }
        
        
        try {
          const stream =
            await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: true,
            });

          if (cancelled) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }

          localStreamRef.current = stream;

          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }

          setVideoReady(true);
        } catch (mediaError) {
          console.error("Camera/microphone error:", mediaError);
          setCallStatus(
            "Camera or microphone permission is required."
          );
        }

        if (cancelled) return;

        socket = io("https://mentorhub-x4dj.onrender.com", {
          transports: ["websocket", "polling"],
        });

        socketRef.current = socket;

        const peer = new RTCPeerConnection({
          iceServers: [
            {
              urls: "stun:stun.l.google.com:19302",
            },
          ],
        });

        peerRef.current = peer;

        localStreamRef.current?.getTracks().forEach((track) => {
          peer.addTrack(track, localStreamRef.current!);
        });

        peer.ontrack = (event) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject =
              event.streams[0];
          }

          setCallStatus("Video call connected");
        };

        peer.onicecandidate = (event) => {
          if (event.candidate) {
            socket?.emit("webrtc_ice_candidate", {
              sessionId: currentSessionId,
              candidate: event.candidate,
            });
          }
        };

        peer.onconnectionstatechange = () => {
          if (peer.connectionState === "connected") {
            setCallStatus("Video call connected");
          } else if (
            peer.connectionState === "disconnected" ||
            peer.connectionState === "failed"
          ) {
            setCallStatus(
              "Call disconnected. Please refresh."
            );
          }
        };

        socket.on("connect", () => {
          setConnected(true);

          socket?.emit("join_session", {
            sessionId: currentSessionId,
          });
        });

        socket.on("disconnect", () => {
          setConnected(false);
          setCallStatus("Connection lost...");
        });

        socket.on("connect_error", (err) => {
          console.error("Socket error:", err.message);
          setConnected(false);
        });

        socket.on("session_joined", () => {
          if (localStreamRef.current) {
            socket?.emit("peer_ready", {
              sessionId: currentSessionId,
            });
          }
        });
           socket.on("session_ended", () => {
         // Close WebRTC connection
          peerRef.current?.close();
           peerRef.current = null;

       // Stop local camera and microphone
         localStreamRef.current
           ?.getTracks()
         .forEach((track) => track.stop());

         localStreamRef.current = null;

           // Clear video elements
          if (localVideoRef.current) {
           localVideoRef.current.srcObject = null;
        }

       if (remoteVideoRef.current) {
           remoteVideoRef.current.srcObject = null;
        }
         const peer = peerRef.current;

                 if (peer) {
                  (peer as RTCPeerConnection).close()
                  peerRef.current = null;
                }
         setVideoReady(false);
          setCallStatus("Mentor has ended the session.");

         

             if (session?.mentor_id === userId) {
                  router.push("/dashboard/mentor");
            } else {
                   router.push("/dashboard/student");
             }
         
     });
        
        socket.on(
          "editor_state",
          (data: {
            code?: string;
            language?: Language;
          }) => {
            if (typeof data.code === "string") {
              setCode(data.code);
            }

            if (
              data.language === "javascript" ||
              data.language === "python"
            ) {
              setLanguage(data.language);
            }
          }
        );

        
        socket.on(
          "peer_ready",
          async (data: { socketId: string }) => {
            try {
              if (
                !socket ||
                !peer ||
                !localStreamRef.current ||
                data.socketId === socket.id
              ) {
                return;
              }

              if (socket.id! < data.socketId) {
                if (peer.signalingState !== "stable") return;

                const offer = await peer.createOffer();
                await peer.setLocalDescription(offer);

                socket.emit("webrtc_offer", {
                  sessionId: currentSessionId,
                  offer,
                });

                setCallStatus("Calling participant...");
              }
            } catch (err) {
              console.error("Offer error:", err);
              setCallStatus("Unable to start call.");
            }
          }
        );

        socket.on(
          "webrtc_offer",
          async (data: {
            offer: RTCSessionDescriptionInit;
          }) => {
            try {
              if (!peer) return;

              await peer.setRemoteDescription(
                new RTCSessionDescription(data.offer)
              );

              const answer = await peer.createAnswer();
              await peer.setLocalDescription(answer);

              socket?.emit("webrtc_answer", {
                sessionId: currentSessionId,
                answer,
              });

              for (const candidate of pendingCandidatesRef.current) {
                await peer.addIceCandidate(
                  new RTCIceCandidate(candidate)
                );
              }

              pendingCandidatesRef.current = [];
              setCallStatus("Connecting video call...");
            } catch (err) {
              console.error("Answer error:", err);
            }
          }
        );

        socket.on(
          "webrtc_answer",
          async (data: {
            answer: RTCSessionDescriptionInit;
          }) => {
            try {
              if (!peer) return;

              await peer.setRemoteDescription(
                new RTCSessionDescription(data.answer)
              );

              for (const candidate of pendingCandidatesRef.current) {
                await peer.addIceCandidate(
                  new RTCIceCandidate(candidate)
                );
              }

              pendingCandidatesRef.current = [];
            } catch (err) {
              console.error("Remote answer error:", err);
            }
          }
        );

        socket.on(
          "webrtc_ice_candidate",
          async (data: {
            candidate: RTCIceCandidateInit;
          }) => {
            try {
              if (!peer.remoteDescription) {
                pendingCandidatesRef.current.push(
                  data.candidate
                );
                return;
              }

              await peer.addIceCandidate(
                new RTCIceCandidate(data.candidate)
              );
            } catch (err) {
              console.error("ICE candidate error:", err);
            }
          }
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    startSession();

    return () => {
      cancelled = true;
       socket?.off("session_ended");
      socket?.disconnect();
      socketRef.current = null;

      peerRef.current?.close();
      peerRef.current = null;

      localStreamRef.current
        ?.getTracks()
        .forEach((track) => track.stop());

      localStreamRef.current = null;
    };
  }, [sessionToken]);

 
  useEffect(() => {
    if (!session?.session_id || !userId) return;

    let active = true;

    const sessionId = String(session.session_id);

    const channel = supabase
      .channel(`live-session-chat-${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;

          if (!active) return;

          setMessages((previous) => {
            if (
              previous.some(
                (message) =>
                  message.message_id === newMessage.message_id
              )
            ) {
              return previous;
            }

            return [...previous, newMessage].sort(
              (a, b) =>
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime()
            );
          });
        }
      )
      .subscribe();

    async function loadMessages() {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      if (!active) return;

      if (error) {
        console.error("Chat history error:", error.message);
        return;
      }

      setMessages((previous) => {
        const combined = [...(data || []), ...previous];
        const unique = new Map(
          combined.map((message) => [
            message.message_id,
            message,
          ])
        );

        return Array.from(unique.values()).sort(
          (a, b) =>
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime()
        );
      });
    }

    loadMessages();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [session?.session_id, userId]);


  async function sendMessage(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const text = newMessage.trim();

    if (!text || !session || !userId || sending) return;

    setSending(true);

    try {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          session_id: session.session_id,
          sender_id: userId,
          message_text: text,
          message_type: "text",
        })
        .select()
        .single();

      if (error) {
        alert(error.message);
        return;
      }

      setMessages((previous) => {
        if (
          previous.some(
            (message) => message.message_id === data.message_id
          )
        ) {
          return previous;
        }

        return [...previous, data];
      });

      setNewMessage("");
    } catch (err) {
      console.error("Message sending error:", err);
      alert("Unable to send message.");
    } finally {
      setSending(false);
    }
  }

  function toggleCamera() {
    const track = localStreamRef.current?.getVideoTracks()[0];

    if (track) {
      track.enabled = !track.enabled;
      setCameraEnabled(track.enabled);
    }
  }

  function toggleMic() {
    const track = localStreamRef.current?.getAudioTracks()[0];

    if (track) {
      track.enabled = !track.enabled;
      setMicEnabled(track.enabled);
    }
  }

 async function endCall() {
  try {

    const isMentor = session?.mentor_id === userId;

    
    if (isMentor) {
      if (!session?.session_id) {
        throw new Error("Session ID not found");
      }

      const { data: authData } = await supabase.auth.getSession();

      const accessToken = authData.session?.access_token;

      if (!accessToken) {
        throw new Error("Authentication token not found");
      }

      const response = await fetch(
        "https://mentorhub-x4dj.onrender.com/api/sessions/${session.session_id}/end",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to end session");
      }
    }

    
    peerRef.current?.close();
    peerRef.current = null;

    localStreamRef.current
      ?.getTracks()
      .forEach((track) => track.stop());

    localStreamRef.current = null;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    setVideoReady(false);
    setCallStatus(
      isMentor
        ? "Session ended by Mentor."
        : "You left the call. Session is still active."
    );

  } catch (error) {
    console.error("End call error:", error);
    setCallStatus("Unable to end call. Please try again.");
  }
}
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-purple-900">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-purple-200 border-t-purple-700" />
          <p className="font-semibold">
            Joining MentorHub Session...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white p-6 text-purple-950">
        <div className="w-full max-w-md rounded-2xl border border-purple-200 bg-purple-50 p-8 text-center">
          <h2 className="text-2xl font-bold text-purple-800">
            Unable to Join Session
          </h2>

          <p className="mt-3 text-gray-600">{error}</p>

          <a
            href="/dashboard/student"
            className="mt-6 inline-block rounded-xl bg-purple-700 px-6 py-3 font-semibold text-white" >
            Back to Dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-3 text-purple-950 md:p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-purple-800 px-5 py-4 text-white shadow-lg">
        <div>
          <h1 className="text-2xl font-bold">MentorHub</h1>
          <p className="mt-1 text-sm text-purple-100">
            {session?.title || "Live Mentorship Session"}
          </p>
        </div>

        <div
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
            connected
              ? "bg-white text-green-700"
              : "bg-purple-950 text-white"
          }`}
        >
          {connected ? (
            <Wifi size={17} />
          ) : (
            <WifiOff size={17} />
          )}
          {connected ? "Connected" : "Connecting..."}
        </div>
      </header>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        {/* Monaco Shared Editor */}
        <div className="overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-200 bg-purple-100 px-4 py-4 md:px-5">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-purple-900">
                <Code2 size={21} />
                Shared Code Editor
              </h2>
              <p className="mt-1 text-xs text-purple-600">
                Collaborate and write code together
              </p>
            </div>

            <select
              value={language}
              onChange={(event) =>
                changeLanguage(
                  event.target.value as Language
                )
              }
              className="rounded-lg border border-purple-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900 outline-none"
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 border-b bg-gray-100 p-3">
            <button
              onClick={runCode}
              disabled={running}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              <Play size={16} />
              {running ? "Running..." : "Run Code"}
            </button>

            <button
              onClick={() => {
                setCode(samples[language]);
                setOutput("");

                socketRef.current?.emit("code_update", {
                  sessionId: sessionIdRef.current,
                  code: samples[language],
                  language,
                });
              }}
              className="flex items-center gap-2 rounded-lg bg-purple-100 px-3 py-2 text-sm font-semibold text-purple-800 hover:bg-purple-200"
            >
              <Code2 size={16} />
              Sample Code
            </button>

            <button
              onClick={() => {
                setCode("");
                setOutput("");

                socketRef.current?.emit("code_update", {
                  sessionId: sessionIdRef.current,
                  code: "",
                  language,
                });
              }}
              className="flex items-center gap-2 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-200"
            >
              <Trash2 size={16} />
              Clear
            </button>

            <button
              onClick={downloadCode}
              className="flex items-center gap-2 rounded-lg bg-blue-100 px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-200"
            >
              <Download size={16} />
              Download
            </button>
          </div>

          <div className="h-[420px] md:h-[520px]">
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={handleCodeChange}
              options={{
                fontSize: 15,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                wordWrap: "on",
                tabSize: 4,
                lineNumbers: "on",
                autoClosingBrackets: "always",
                formatOnPaste: true,
                padding: { top: 16 },
              }}
            />
          </div>

          <div className="bg-gray-900 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold text-white">
                <Terminal size={18} />
                Output
              </h3>

              <button
                onClick={() => setOutput("")}
                className="text-sm text-gray-300 hover:text-white"
              >
                Clear Output
              </button>
            </div>

            <pre className="min-h-24 whitespace-pre-wrap break-words rounded-lg bg-black p-4 font-mono text-sm text-green-400">
              {output || "Your program output will appear here..."}
            </pre>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6">

          <div className="overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-md">
            <div className="border-b border-purple-200 bg-purple-100 px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-purple-900">
                <Video size={20} />
                Video Call
              </h2>
              <p className="mt-1 text-xs text-purple-600">
                {callStatus}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-purple-950 p-3">
              <div className="relative min-h-36 overflow-hidden rounded-xl bg-gray-900">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-48 w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded-lg bg-purple-800 px-2 py-1 text-xs text-white">
                   {userRole === "mentor"
                   ? `Mentor: ${mentorName}`
                    : `Student: ${studentName}`}
                </span>
              </div>

              <div className="relative min-h-36 overflow-hidden rounded-xl bg-gray-900">
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="h-48 w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded-lg bg-purple-800 px-2 py-1 text-xs text-white">
                  {userRole === "mentor"
                     ? `Student: ${studentName}`
                          : `Mentor: ${mentorName}`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 bg-purple-50 p-4">
              <button
                onClick={toggleMic}
                disabled={!videoReady}
                className="flex items-center gap-2 rounded-xl bg-purple-100 px-4 py-2 font-semibold text-purple-900 disabled:opacity-50"
              >
                {micEnabled ? (
                  <Mic size={18} />
                ) : (
                  <MicOff size={18} />
                )}
                {micEnabled ? "Mute" : "Unmute"}
              </button>

              <button
                onClick={toggleCamera}
                disabled={!videoReady}
                className="flex items-center gap-2 rounded-xl bg-purple-100 px-4 py-2 font-semibold text-purple-900 disabled:opacity-50"
              >
                {cameraEnabled ? (
                  <Video size={18} />
                ) : (
                  <VideoOff size={18} />
                )}
                {cameraEnabled ? "Camera Off" : "Camera On"}
              </button>

              <button
                onClick={endCall}
                disabled={!videoReady}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
              >
                <PhoneOff size={18} />
                End Call
              </button>
            </div>
          </div>

          
          <div className="flex min-h-[430px] flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-md">
            <div className="border-b border-purple-200 bg-purple-100 px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-purple-900">
                <UserRound size={20} />
                Session Chat
              </h2>
              <p className="mt-1 text-xs text-purple-600">
                Same conversation as Dashboard Messages
              </p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-white p-4">
              {messages.length === 0 ? (
                <div className="flex h-full min-h-32 items-center justify-center text-center text-sm text-gray-500">
                  No messages yet. Start chatting!
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.message_id}
                    className={`flex ${
                      message.sender_id === userId
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    <div
                      className={`inline-block w-fit min-w-[70px] max-w-[85%] break-words whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-6 ${
                        message.sender_id === userId
                          ? "bg-purple-700 text-white"
                          : "bg-purple-100 text-purple-950"
                      }`}
                    >
                      <p className="mb-1 text-xs font-semibold opacity-75">
                       {message.sender_id === userId
                          ? userRole === "mentor"
                          ? `Mentor: ${mentorName}`
                            : `Student: ${studentName}`
                              : userRole === "mentor"
                                ? `Student: ${studentName}`
                                  : `Mentor: ${mentorName}`}
                      </p>

                      <p>{message.message_text}</p>

                      <p className="mt-1 text-right text-[10px] opacity-75">
                        {new Date(
                          message.created_at
                        ).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={sendMessage}
              className="flex gap-2 border-t border-purple-200 bg-purple-50 p-3"
            >
              <input
                value={newMessage}
                onChange={(event) =>
                  setNewMessage(event.target.value)
                }
                placeholder="Type your message..."
                disabled={sending}
                className="min-w-0 flex-1 rounded-xl border border-purple-300 bg-white px-3 py-3 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:border-purple-700"
              />

              <button
                type="submit"
                disabled={!newMessage.trim() || sending}
                className="flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-3 font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
              >
                <Send size={17} />
                <span className="hidden sm:inline">
                  {sending ? "Sending..." : "Send"}
                </span>
              </button>
            </form>
          </div>
        </div>
      </section>

      <footer className="mt-6 text-center text-sm text-gray-500">
        MentorHub | One-to-One Mentorship Platform
      </footer>
    </main>
  );
}

export default function LiveSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-purple-800">
          Loading MentorHub...
        </div>
      }
    >
      <LiveSessionContent />
    </Suspense>
  );
}