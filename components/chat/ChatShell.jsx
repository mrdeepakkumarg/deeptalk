"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import ChatArea from "./ChatArea";
import SettingsModal from "./SettingsModal";

export default function ChatShell() {
  const sidebarOpen = useStore((s) => s.sidebarOpen);
  const [desktopSidebar, setDesktopSidebar] = useState(true);

  /* Keyboard shortcuts */
  useEffect(() => {
    function onKey(e) {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        useStore.getState().newChat();
      } else if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setDesktopSidebar((v) => !v);
      } else if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        useStore.setState({ sidebarOpen: true });
        requestAnimationFrame(() =>
          document.getElementById("chat-search")?.focus()
        );
      } else if (e.key === "Escape") {
        useStore.setState({ sidebarOpen: false, settingsOpen: false });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      {/* Desktop sidebar */}
      <div
        className={`hidden lg:block shrink-0 overflow-hidden transition-[width] duration-300 ${
          desktopSidebar ? "w-[280px]" : "w-0"
        }`}
      >
        <Sidebar />
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => useStore.setState({ sidebarOpen: false })}
            />
            <motion.div
              className="fixed inset-y-0 left-0 z-50 w-[300px] max-w-[85vw] lg:hidden"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ duration: 0.25, ease: [0.21, 0.61, 0.35, 1] }}
            >
              <Sidebar drawer />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onToggleSidebar={() =>
            window.innerWidth >= 1024
              ? setDesktopSidebar((v) => !v)
              : useStore.setState({ sidebarOpen: true })
          }
        />
        <ChatArea />
      </div>

      <SettingsModal />
    </div>
  );
}
