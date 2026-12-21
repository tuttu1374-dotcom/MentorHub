"use client";

import {socket} from "@/lib/socket";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Session = {
  session_id: string;
  title: string | null;
  start_time: string | null;
  mentor_id: string;
};

type Message = {
  message_id: string;
  session_id: string;
  sender_id: string;
  message_text: string;
  message_type: string;
  created_at: string;
};

export default function StudentMessages() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    socket.connect();

  socket.on("connect", () => {
    console.log("Socket connected:", socket.id);
  });
 
   socket.on("receive_message", (message: Message) => {
          setMessages((prev) => {
      if (prev.some((m) => m.message_id === message.message_id)) {
         return prev;
      }
      return [...prev, message];
    });
  });
 
  socket.on("disconnect", () => {
    console.log("Socket disconnected");
  });

  return () => {
    socket.off("connect");
    socket.off("disconnect");
    socket.off("receive_message");
    socket.disconnect();
  };
    

  }, []);

  useEffect(() => {
     loadSessions();

  }, []);

  async function loadSessions() {
    setLoading(true);
     
    try{
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      router.replace("/login");
      setLoading(false);
      return;
    }

    const user = authData.user;
    setUserId(user.id);
    console.log("Logged-in Student ID:", user.id);

    const { data, error } = await supabase
      .from("sessions")
      .select("session_id, title, start_time, mentor_id")
      .eq("student_id", user.id)
      .in("status", ["accepted", "scheduled"])
      .order("start_time", { ascending: true });

    if (error) {
      alert(error.message);
    } else {
       
      setSessions(data || []);
    } } catch (err) {
        console.error("Session loading error: " ,err);
        alert("Failed to load sessions.");
    } finally {
          setLoading(false);
    }

    
  }

  async function openChat(session: Session) {
    setSelectedSession(session);
    socket.emit("join_session", session.session_id);
    setMessages([]);

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("session_id", session.session_id)
      .order("created_at", { ascending: true });
      console.log("Sessions data:", data);
      console.log("Sessions error:", error);

    if (error) {
      alert(error.message);
    } else {

      setMessages(data || []);
    }
  }

  async function sendMessage(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!messageText.trim() || !selectedSession || sending) {
      return;
    }

    setSending(true);

    const text = messageText.trim();

    const { data, error } = await supabase
      .from("messages")
      .insert({
        session_id: selectedSession.session_id,
        sender_id: userId,
        message_text: text,
        message_type: "text",
      })
      .select()
      .single();

    if (error) {
      alert(error.message);
    } else {
        socket.emit("send_message", data);
      setMessages((previous) => {
        if (previous.some((m) => m.message_id === data.message_id)) {
          return previous;
        }
        return [...previous, data];
      });

      setMessageText("");
    }

    setSending(false);
  }

  useEffect(() => {
    if (!selectedSession) return;

    const channel = supabase
      .channel(`student-chat-${selectedSession.session_id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `session_id=eq.${selectedSession.session_id}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;

          setMessages((previous) => {
            if (
              previous.some(
                (message) =>
                  message.message_id === newMessage.message_id
              )
            ) {
              return previous;
            }

            return [...previous, newMessage];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedSession]);

  return (
    <div className="min-h-screen bg-white p-3 md:p-4">

      
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-purple-950">
            Messages
          </h1>
          <p className="text-xs text-gray-700">
            Chat with your mentor
          </p>
        </div>

        <button
          onClick={() => router.push("/dashboard/student")}
          className="rounded-lg border border-purple-700 px-3 py-2 text-sm font-semibold text-purple-800 hover:bg-purple-100"
        >
          ← Back
        </button>
      </div>

      
      <div className="grid h-[430px] grid-cols-1 overflow-hidden rounded-xl border border-purple-300 md:grid-cols-[190px_1fr]">

        
        <div className="min-h-0 border-b border-purple-200 bg-purple-50 md:border-b-0 md:border-r">
          <h2 className="border-b border-purple-200 px-3 py-3 text-sm font-bold text-purple-950">
            My Sessions
          </h2>

          <div className="max-h-[110px] overflow-y-auto md:max-h-[380px]">
            {loading ? (
              <p className="p-3 text-sm text-gray-700">
                Loading...
              </p>
            ) : sessions.length === 0 ? (
              <p className="p-3 text-sm text-gray-700">
                No accepted sessions.
              </p>
            ) : (
              sessions.map((session) => (
                <button
                  key={session.session_id}
                  onClick={() => openChat(session)}
                  className={`w-full border-b border-purple-100 p-3 text-left hover:bg-purple-100 ${
                    selectedSession?.session_id === session.session_id
                      ? "bg-purple-200"
                      : "bg-white"
                  }`}
                >
                  <p className="text-sm font-semibold text-purple-950">
                    {session.title || "Mentorship Session"}
                  </p>

                  <p className="mt-1 text-xs text-gray-700">
                    Mentor: {session.mentor_id.slice(0, 8)}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        
        <div className="flex min-h-0 flex-col bg-white">
          {selectedSession ? (
            <>
              <div className="border-b border-purple-200 px-3 py-2">
                <p className="text-sm font-bold text-purple-950">
                  {selectedSession.title || "Mentor Chat"}
                </p>

                <p className="text-xs text-gray-700">
                  Mentor: {selectedSession.mentor_id.slice(0, 12)}
                </p>
              </div>

              
              <div className="flex-1 min-h-0 space-y-4 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <p className="pt-8 text-center text-sm text-gray-700">
                    No messages yet. Start the conversation!
                  </p>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.message_id}
                      className={`flex  ${ 
                        message.sender_id === userId
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                       className={`inline-block w-fit max-w-[75%] min-w-[70px] rounded-2xl px-3 py-2 text-sm leading-6 break-words whitespace-pre-wrap ${
                          message.sender_id === userId
                           ? "bg-purple-700 text-white"
                            : "bg-purple-100 text-purple-950"
                              }`}  >
                        <p className="break-words text-sm">
                          {message.message_text}
                        </p>

                        <p className="mt-1 text-right text-[10px]">
                          {new Date(message.created_at).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" }
                          )}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

            
              <form
                onSubmit={sendMessage}
                className="flex gap-2 border-t border-purple-200 p-2"
              >
                <input
                  type="text"
                  value={messageText}
                  onChange={(event) =>
                    setMessageText(event.target.value)
                  }
                  placeholder="Type your message..."
                  disabled={sending}
                  className="min-w-0 flex-1 rounded-lg border border-purple-400 px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-600 focus:border-purple-700"
                />

                <button
                  type="submit"
                  disabled={!messageText.trim() || sending}
                  className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
                >
                  {sending ? "..." : "Send"}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-4 text-center text-sm text-gray-700">
              Select a session to start chatting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}