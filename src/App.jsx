import { useState, useEffect, useCallback } from "react";
import {
  getMemberships,
  getActiveRoomId,
  setActiveRoom,
  forgetMembership,
  updateMembershipName,
} from "./utils/storage";
import { apiFetch } from "./api/client";
import Home from "./components/Home";
import PairingManager from "./components/PairingManager";
import ShareTextLink from "./components/ShareTextLink";
import ItemFeed from "./components/ItemFeed";
import FileUpload from "./components/FileUpload";
import DeviceList from "./components/DeviceList";
import ThemeDropdown from "./components/ThemeDropdown";

export default function App() {
  const [memberships, setMemberships] = useState(() => getMemberships());
  const [activeRoomId, setActiveRoomId] = useState(() => getActiveRoomId());
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem("ushare_theme") || "light");
  const [killedRoomModal, setKilledRoomModal] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ushare_theme", theme);
  }, [theme]);

  const syncSession = useCallback(() => {
    setMemberships(getMemberships());
    setActiveRoomId(getActiveRoomId());
  }, []);

  useEffect(() => {
    const handleRoomKilled = (e) => {
      const { roomId, roomName } = e.detail || {};
      const targetId = roomId || getActiveRoomId();
      if (targetId) {
        forgetMembership(targetId);
      }
      setActiveRoom(null);
      syncSession();
      setKilledRoomModal({ roomName: roomName || "This room" });
    };

    const handleDeviceRevoked = (e) => {
      const targetId = e.detail?.roomId || getActiveRoomId();
      if (targetId) {
        forgetMembership(targetId);
      }
      setActiveRoom(null);
      syncSession();
    };

    window.addEventListener("ushare:room-killed", handleRoomKilled);
    window.addEventListener("ushare:device-revoked", handleDeviceRevoked);
    return () => {
      window.removeEventListener("ushare:room-killed", handleRoomKilled);
      window.removeEventListener("ushare:device-revoked", handleDeviceRevoked);
    };
  }, [syncSession]);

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

  const handleKillRoom = async (room) => {
    try {
      await apiFetch(`/rooms/${room.roomId}`, {
        method: "DELETE",
        headers: {
          "x-device-token": room.token,
        },
      });
    } catch (err) {
      // If the room or token was already removed/killed, clean up local membership anyway
      if (![401, 404, 410].includes(err.status)) {
        throw err;
      }
    }
    forgetMembership(room.roomId);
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
          <ThemeDropdown theme={theme} onChange={setTheme} />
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
            onKillRoom={handleKillRoom}
            onSessionChange={syncSession}
          />
        </main>
      )}

      {killedRoomModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="killed-modal-title">
          <div className="card modal-card">
            <div className="modal-icon" aria-hidden="true">✕</div>
            <h2 id="killed-modal-title" className="modal-title">
              Room killed by owner
            </h2>
            <p className="modal-description">
              <strong>{killedRoomModal.roomName}</strong> was closed by the room owner and its shared items were removed.
            </p>
            <button
              type="button"
              className="btn btn-primary modal-action"
              onClick={() => setKilledRoomModal(null)}
            >
              Go to Home
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
