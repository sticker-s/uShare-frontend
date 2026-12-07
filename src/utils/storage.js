const MEMBERSHIPS_KEY = "ushare_memberships";
const ACTIVE_ROOM_KEY = "ushare_active_room";
const AUTH_KEY = "ushare_auth";
const ROOM_KEY = "ushare_room_key";

const emptyAuth = {
  token: null,
  roomId: null,
  deviceName: null,
  role: null,
  roomName: null,
};

const readList = () => {
  try {
    const raw = localStorage.getItem(MEMBERSHIPS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const writeList = (list) => {
  localStorage.setItem(MEMBERSHIPS_KEY, JSON.stringify(list));
};

const migrateLegacySession = (list) => {
  if (list.length > 0) return list;

  const legacy = localStorage.getItem(AUTH_KEY);
  if (!legacy) return list;

  try {
    const old = JSON.parse(legacy);
    if (!old?.token || !old?.roomId) return list;

    const migrated = [
      {
        token: old.token,
        roomId: old.roomId,
        deviceName: old.deviceName,
        role: old.role,
        roomName: old.roomName || "Saved room",
        roomKey: localStorage.getItem(ROOM_KEY) || "",
        joinedAt: Date.now(),
      },
    ];
    writeList(migrated);
    if (!localStorage.getItem(ACTIVE_ROOM_KEY)) {
      localStorage.setItem(ACTIVE_ROOM_KEY, old.roomId);
    }
    return migrated;
  } catch {
    return list;
  }
};

export const getMemberships = () => migrateLegacySession(readList());

export const getActiveRoomId = () => localStorage.getItem(ACTIVE_ROOM_KEY);

export const setActiveRoom = (roomId) => {
  if (!roomId) {
    localStorage.removeItem(ACTIVE_ROOM_KEY);
    localStorage.removeItem(ROOM_KEY);
    localStorage.removeItem(AUTH_KEY);
    return;
  }

  const membership = getMemberships().find((item) => item.roomId === roomId);
  if (!membership) return;

  localStorage.setItem(ACTIVE_ROOM_KEY, roomId);
  if (membership.roomKey) {
    localStorage.setItem(ROOM_KEY, membership.roomKey);
  } else {
    localStorage.removeItem(ROOM_KEY);
  }
  localStorage.setItem(
    AUTH_KEY,
    JSON.stringify({
      token: membership.token,
      roomId: membership.roomId,
      deviceName: membership.deviceName,
      role: membership.role,
      roomName: membership.roomName,
    })
  );
};

export const saveAuthData = (token, roomId, deviceName, role, roomName) => {
  const roomKey = localStorage.getItem(ROOM_KEY) || "";
  const next = getMemberships().filter((item) => item.roomId !== roomId);
  next.unshift({
    token,
    roomId,
    deviceName,
    role,
    roomName: roomName || "Untitled room",
    roomKey,
    joinedAt: Date.now(),
  });
  writeList(next);
  setActiveRoom(roomId);
};

export const getAuthData = () => {
  const roomId = getActiveRoomId();
  if (!roomId) return { ...emptyAuth };

  const membership = getMemberships().find((item) => item.roomId === roomId);
  if (!membership) return { ...emptyAuth };

  return {
    token: membership.token,
    roomId: membership.roomId,
    deviceName: membership.deviceName,
    role: membership.role,
    roomName: membership.roomName,
  };
};

export const updateMembershipName = (roomId, roomName) => {
  if (!roomId || !roomName) return false;
  let changed = false;
  const next = getMemberships().map((item) => {
    if (item.roomId !== roomId || item.roomName === roomName) return item;
    changed = true;
    return { ...item, roomName };
  });
  if (changed) writeList(next);
  return changed;
};

export const forgetMembership = (roomId) => {
  writeList(getMemberships().filter((item) => item.roomId !== roomId));
  if (getActiveRoomId() === roomId) setActiveRoom(null);
};

export const dropActiveMembership = () => {
  const roomId = getActiveRoomId();
  if (roomId) forgetMembership(roomId);
};

export const clearAuthData = () => {
  localStorage.removeItem(MEMBERSHIPS_KEY);
  localStorage.removeItem(ACTIVE_ROOM_KEY);
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(ROOM_KEY);
  localStorage.removeItem("token");
  localStorage.removeItem("roomId");
  localStorage.removeItem("deviceName");
  localStorage.removeItem("role");
};

export const saveRoomKey = (keyString) => {
  localStorage.setItem(ROOM_KEY, keyString);
  const roomId = getActiveRoomId();
  if (!roomId) return;
  writeList(
    getMemberships().map((item) =>
      item.roomId === roomId ? { ...item, roomKey: keyString } : item
    )
  );
};

export const getRoomKey = () => {
  const roomId = getActiveRoomId();
  if (!roomId) return localStorage.getItem(ROOM_KEY);
  const membership = getMemberships().find((item) => item.roomId === roomId);
  return membership?.roomKey || localStorage.getItem(ROOM_KEY);
};
