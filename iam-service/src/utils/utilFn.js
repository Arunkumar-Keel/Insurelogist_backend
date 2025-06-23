import { format } from 'date-fns';
import crypto from 'crypto';


//(YYYY-MM-DD) to "DD/MM/YYYY".
export const formatDate = (dateStr) => {
    if (!dateStr) return null;
    return format(new Date(dateStr), 'dd/MM/yyyy');
};

//(HH:mm:ss) to "hh:mm a" (12-hour format with AM/PM).
export const formatTime = (timeStr) => {
    if (!timeStr) return null;
    return format(new Date(`1970-01-01T${timeStr}`), 'hh:mm a');
};


export const cleanRequestBody = (body, keyMap = {}) => {
    return Object.fromEntries(
        Object.entries(body)
            .filter(([_, value]) => value !== undefined && value !== "")
            .map(([key, value]) => [keyMap[key] || key, value]) // Rename keys if keyMap exists
    );
};

export const generateUniqueId = (length, prefix = '', onlyNumbers = false) => {
    const chars = onlyNumbers ? '0123456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

    let id = prefix;
    for (let i = 0; i < length; i++) {
        const randomIndex = crypto.randomInt(0, chars.length);
        id += chars[randomIndex];
    }

    return id;
};

