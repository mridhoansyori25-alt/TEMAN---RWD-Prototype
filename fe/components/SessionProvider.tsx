"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  checkBackendHealth,
  resetBackendSession,
  type MessageSource,
} from "@/lib/api";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: number;
  source?: MessageSource;
  editableDraft?: string;
  privacyNote?: string;
  safetyCheckPrompt?: boolean;
  noSourceNote?: boolean;
  blocked?: boolean;
  mode?: "live" | "local";
}

export type SimulatedEdgeState =
  | null
  | "timeout_warning"
  | "offline"
  | "busy"
  | "blocked"
  | "no_source"
  | "expired";

interface SessionContextValue {
  messages: ChatMessage[];
  draft: string;
  setDraft: (value: string) => void;
  sessionId: string | null;
  setSessionId: (id: string | null) => void;
  hasAcceptedPrivacy: boolean;
  acceptPrivacy: () => void;
  crisisActive: boolean;
  setCrisisActive: (value: boolean) => void;
  priorThreatSeen: boolean;
  setPriorThreatSeen: (value: boolean) => void;
  addMessage: (msg: Omit<ChatMessage, "id" | "createdAt">) => ChatMessage;
  backendStatus: "checking" | "live" | "local";
  recheckBackend: () => Promise<boolean>;
  secondsLeft: number;
  sessionStarted: boolean;
  sessionExpired: boolean;
  extendSession: () => void;
  touchActivity: () => void;
  wipeSession: () => Promise<void>;
  cameFromChat: boolean;
  setCameFromChat: (value: boolean) => void;
  simulatedEdge: SimulatedEdgeState;
  setSimulatedEdge: (edge: SimulatedEdgeState) => void;
  openingReplayCount: number;
  triggerOpeningReplay: () => void;
}

const SESSION_DURATION_SEC = 1800;

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [hasAcceptedPrivacy, setHasAcceptedPrivacy] = useState(false);
  const [crisisActive, setCrisisActive] = useState(false);
  const [priorThreatSeen, setPriorThreatSeen] = useState(false);
  const [backendStatus, setBackendStatus] = useState<"checking" | "live" | "local">("checking");
  const [secondsLeft, setSecondsLeft] = useState(SESSION_DURATION_SEC);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [cameFromChat, setCameFromChat] = useState(false);
  const [simulatedEdge, setSimulatedEdge] = useState<SimulatedEdgeState>(null);
  const [openingReplayCount, setOpeningReplayCount] = useState(0);

  const sessionStarted = hasAcceptedPrivacy || messages.length > 0;
  const sessionIdRef = useRef<string | null>(null);
  sessionIdRef.current = sessionId;

  const recheckBackend = useCallback(async () => {
    setBackendStatus("checking");
    const ok = await checkBackendHealth();
    setBackendStatus(ok ? "live" : "local");
    return ok;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkBackendHealth(controller.signal).then((ok) => {
      if (!controller.signal.aborted) {
        setBackendStatus(ok ? "live" : "local");
      }
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!sessionStarted || sessionExpired) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setMessages([]);
          setDraft("");
          setCrisisActive(false);
          setPriorThreatSeen(false);
          setSessionExpired(true);
          void resetBackendSession(sessionIdRef.current);
          setSessionId(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionStarted, sessionExpired]);

  const touchActivity = useCallback(() => {
    setSecondsLeft(SESSION_DURATION_SEC);
    setSessionExpired(false);
  }, []);

  const acceptPrivacy = useCallback(() => {
    setHasAcceptedPrivacy(true);
    setSessionExpired(false);
    setSecondsLeft(SESSION_DURATION_SEC);
  }, []);

  const extendSession = useCallback(() => {
    setSecondsLeft(SESSION_DURATION_SEC);
    setSessionExpired(false);
    if (simulatedEdge === "timeout_warning" || simulatedEdge === "expired") {
      setSimulatedEdge(null);
    }
  }, [simulatedEdge]);

  const addMessage = useCallback(
    (msg: Omit<ChatMessage, "id" | "createdAt">): ChatMessage => {
      const full: ChatMessage = {
        ...msg,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, full]);
      setSecondsLeft(SESSION_DURATION_SEC);
      setSessionExpired(false);
      return full;
    },
    [],
  );

  const wipeSession = useCallback(async () => {
    const prevId = sessionIdRef.current;
    setMessages([]);
    setDraft("");
    setSessionId(null);
    setHasAcceptedPrivacy(false);
    setCrisisActive(false);
    setPriorThreatSeen(false);
    setSecondsLeft(SESSION_DURATION_SEC);
    setSessionExpired(false);
    setCameFromChat(false);
    setSimulatedEdge(null);
    await resetBackendSession(prevId);
    router.replace("/");
  }, [router]);

  const triggerOpeningReplay = useCallback(() => {
    setOpeningReplayCount((c) => c + 1);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      messages,
      draft,
      setDraft,
      sessionId,
      setSessionId,
      hasAcceptedPrivacy,
      acceptPrivacy,
      crisisActive,
      setCrisisActive,
      priorThreatSeen,
      setPriorThreatSeen,
      addMessage,
      backendStatus,
      recheckBackend,
      secondsLeft,
      sessionStarted,
      sessionExpired,
      extendSession,
      touchActivity,
      wipeSession,
      cameFromChat,
      setCameFromChat,
      simulatedEdge,
      setSimulatedEdge,
      openingReplayCount,
      triggerOpeningReplay,
    }),
    [
      messages,
      draft,
      sessionId,
      hasAcceptedPrivacy,
      acceptPrivacy,
      crisisActive,
      priorThreatSeen,
      addMessage,
      backendStatus,
      recheckBackend,
      secondsLeft,
      sessionStarted,
      sessionExpired,
      extendSession,
      touchActivity,
      wipeSession,
      cameFromChat,
      simulatedEdge,
      openingReplayCount,
      triggerOpeningReplay,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession harus dipakai di dalam SessionProvider.");
  }
  return ctx;
}