import { useState } from "react";
import CreateRoom from "./CreateRoom";
import JoinRoom from "./JoinRoom";

export default function Home({ memberships, onOpen, onForget, onKillRoom, onSessionChange }) {
  const [panel, setPanel] = useState("create");
  const [confirmingId, setConfirmingId] = useState(null);
  const [killingId, setKillingId] = useState(null);
  const [error, setError] = useState("");

  const handleKillConfirm = async (room) => {
    setError("");
    setConfirmingId(null);
    setKillingId(room.roomId);
    try {
      await onKillRoom(room);
    } catch (err) {
      setError(err.message || "Failed to kill room");
    } finally {
      setKillingId(null);
    }
  };

  return (
    <div className="home-layout">
      <section className="card home-rooms">
        <div className="card-header">
          <div>
            <h2 className="card-title">Your rooms</h2>
            <p className="card-subtitle">
              Open a room you already belong to, or start another one from this device.
            </p>
          </div>
          <span className="badge">{memberships.length}</span>
        </div>

        {error && <p className="alert-error">{error}</p>}

        {memberships.length === 0 ? (
          <p className="empty-state">No rooms on this device yet. Create one or join with a pairing code.</p>
        ) : (
          <ul className="room-grid">
            {memberships.map((room) => {
              const armed = confirmingId === room.roomId;
              const isOwner = room.role === "owner";
              const isKilling = killingId === room.roomId;

              return (
                <li key={room.roomId} className="room-card">
                  <div className="room-card-top">
                    <h3 className="room-card-name">{room.roomName || "Untitled room"}</h3>
                    <span className="badge">{room.role}</span>
                  </div>
                  <p className="room-card-meta">{room.deviceName}</p>
                  <p className="room-card-id mono">{room.roomId}</p>
                  <div className="btn-group room-card-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isKilling}
                      onClick={() => onOpen(room.roomId)}
                    >
                      Open
                    </button>

                    {isOwner ? (
                      armed ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={isKilling}
                            onClick={() => handleKillConfirm(room)}
                          >
                            {isKilling ? "Killing..." : "Confirm Kill"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={isKilling}
                            onClick={() => setConfirmingId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={isKilling}
                          onClick={() => {
                            setError("");
                            setConfirmingId(room.roomId);
                          }}
                        >
                          {isKilling ? "Killing..." : "Kill Room"}
                        </button>
                      )
                    ) : armed ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => {
                            setConfirmingId(null);
                            onForget(room.roomId);
                          }}
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => setConfirmingId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setError("");
                          setConfirmingId(room.roomId);
                        }}
                      >
                        Forget
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card home-panel">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${panel === "create" ? "active" : ""}`}
            onClick={() => setPanel("create")}
          >
            Create Room
          </button>
          <button
            type="button"
            className={`tab-btn ${panel === "join" ? "active" : ""}`}
            onClick={() => setPanel("join")}
          >
            Join Existing Room
          </button>
        </div>

        {panel === "create" ? (
          <CreateRoom onRoomCreated={onSessionChange} />
        ) : (
          <JoinRoom onJoined={onSessionChange} />
        )}
      </section>
    </div>
  );
}
