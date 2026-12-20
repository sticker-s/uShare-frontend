import { getActiveRoomId, getAuthData } from "../utils/storage";

const BASE_URL = 'https://ushare-backend-f0j1.onrender.com/api';

export const apiFetch = async (endpoint, options = {}) => {
    const { token } = getAuthData();

    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (token && !headers['x-device-token']) {
        headers['x-device-token'] = token;
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    const data = await response.json();

    if (!response.ok) {
        const activeRoomId = getActiveRoomId();
        if (activeRoomId && response.status === 410 && data.code === 'ROOM_KILLED') {
            window.dispatchEvent(
                new CustomEvent('ushare:room-killed', {
                    detail: {
                        roomId: activeRoomId,
                        roomName: data.roomName || 'Room',
                    },
                })
            );
        } else if (activeRoomId && response.status === 401 && data.code === 'DEVICE_REVOKED') {
            window.dispatchEvent(
                new CustomEvent('ushare:device-revoked', {
                    detail: { roomId: activeRoomId },
                })
            );
        }

        const err = new Error(data.error || 'API Request Failed');
        err.status = response.status;
        err.code = data.code;
        err.data = data;
        throw err;
    }
    return data;
};
