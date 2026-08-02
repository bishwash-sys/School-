// auth.js - Talks to the Karobar server for accounts, sessions, and route
// protection. The server holds the database; the browser just carries an
// httpOnly session cookie the server manages for us.

const API_BASE = '/api/auth';

async function apiRequest(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        ...options
    });
    let data = {};
    try {
        data = await res.json();
    } catch (e) {
        // no JSON body - fall through to the generic error message below
    }
    if (!res.ok) {
        throw new Error(data.error || 'Something went wrong. Please try again.');
    }
    return data;
}

// --- Create a new account ---
async function registerUser(email, password) {
    return apiRequest('/signup', {
        method: 'POST',
        body: JSON.stringify({ email, password })
    });
}

// --- Reset an existing account's password (local reset, no email server) ---
async function resetPassword(email, newPassword) {
    return apiRequest('/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, newPassword })
    });
}

// --- Log in ---
async function handleLogin(email, password, rememberMe = false) {
    return apiRequest('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, rememberMe })
    });
}

// --- Session checks ---
async function isAuthenticated() {
    try {
        await apiRequest('/me');
        return true;
    } catch (e) {
        return false;
    }
}

async function getCurrentUserEmail() {
    try {
        const data = await apiRequest('/me');
        return data.email;
    } catch (e) {
        return null;
    }
}

// --- Protect a page: redirect to login if not authenticated ---
async function requireAuth() {
    const ok = await isAuthenticated();
    if (!ok) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// --- Log out ---
async function logout() {
    try {
        await apiRequest('/logout', { method: 'POST' });
    } finally {
        window.location.href = 'login.html';
    }
}
