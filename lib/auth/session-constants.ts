/**
 * Session values shared by the browser and the server. Keep this file free of imports: _app reads it,
 * and session-manager.ts pulls in Node's crypto, which adds ~100 KB to every page.
 */
export const SESSION_TTL_SECONDS = 12 * 60 * 60
export const SESSION_IDLE_MINUTES = 90
export const SESSION_IDLE_MS = SESSION_IDLE_MINUTES * 60 * 1000
export const SESSION_WARN_MS = 10 * 60 * 1000
export const LOCAL_USER_KEY = 'user'
export const LOCAL_SESSION_TOKEN_KEY = 'webycitas_session_token'
export const SESSION_HEADER = 'x-webycitas-session'
