import { useState, useEffect, useCallback } from "react";
import {
  getMemberships,
  getActiveRoomId,
  setActiveRoom,
  forgetMembership,
  updateMembershipName,
} from "./utils/storage";
import Home from "./components/Home";
import PairingManager from "./components/PairingManager";
import ShareTextLink from "./components/ShareTextLink";
import ItemFeed from "./components/ItemFeed";
import FileUpload from "./components/FileUpload";
import DeviceList from "./components/DeviceList";

const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "sepia", label: "Sepia" },
  { id: "midnight", label: "Midnight" },
];

export default function App() {
  const [memberships, setMemberships] = useState(() => getMemberships());
  const [activeRoomId, setActiveRoomId] = useState(() => getActiveRoomId());
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem("ushare_theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ushare_theme", theme);
  }, [theme]);

  const syncSession = () => {
    setMemberships(getMemberships());
    setActiveRoomId(getActiveRoomId());
  };

  const handleGoHome = () => {
    setActiveRoom(null);
    syncSession();
  };

  const handleOpenRoom = (roomId) => {
    setActiveRoom(roomId);
    syncSession();
  };

  const handleForgetRoom = (roomId) => {
    forgetMembership(roomId);
    syncSession();
  };

  const handleRoomNamed = useCallback((roomName) => {
    if (updateMembershipName(activeRoomId, roomName)) {
      setMemberships(getMemberships());
      setActiveRoomId(getActiveRoomId());
    }
  }, [activeRoomId]);

  const triggerFeedRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const auth = memberships.find((room) => room.roomId === activeRoomId) || null;

  return (
    <div className={`app-shell ${auth ? "is-room" : "is-home"}`}>
      <header className="app-header">
        <div className="brand">
          <span>Ushare</span>
          <span role="img" aria-label="cat">😾</span>
        </div>

        {auth && (
          <div className="room-meta header-room">
            <div className="room-id-row">
              <span className="status-dot" />
              <strong>{auth.roomName || "Room"}</strong>
              <span className="badge">{auth.role}</span>
            </div>
            <div className="room-id-row">
              <span className="mono room-id-chip">{auth.roomId}</span>
              <span style={{ fontSize: "0.825rem", color: "var(--text-muted)" }}>
                {auth.deviceName}
              </span>
            </div>
          </div>
        )}

        <div className="header-actions">
          {auth && (
            <button type="button" className="btn btn-secondary" onClick={handleGoHome}>
              Home
            </button>
          )}
          <div className="theme-switcher" role="group" aria-label="Theme mode">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`theme-btn ${theme === t.id ? "active" : ""}`}
                onClick={() => setTheme(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {auth ? (
        <main className="room-workspace" key={auth.roomId}>
          <aside className="room-rail room-rail-left">
            <ShareTextLink onItemShared={triggerFeedRefresh} />
            <FileUpload onFileUploaded={triggerFeedRefresh} />
          </aside>

          <section className="room-chat">
            <ItemFeed refreshTrigger={refreshTrigger} />
          </section>

          <aside className="room-rail room-rail-right">
            {auth.role === "owner" && <PairingManager />}
            <DeviceList onRoomNamed={handleRoomNamed} />
          </aside>
        </main>
      ) : (
        <main className="home-main">
          <Home
            memberships={memberships}
            onOpen={handleOpenRoom}
            onForget={handleForgetRoom}
            onSessionChange={syncSession}
          />
        </main>
      )}
    </div>
  );
}
