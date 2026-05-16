// Wrapper around Google Identity Services (token model).
// The <script src="https://accounts.google.com/gsi/client"> tag in index.html
// exposes `window.google.accounts.oauth2`.

const SCOPES = [
  "email",
  "profile",
  "openid",
  "https://www.googleapis.com/auth/drive.file",
].join(" ")

interface TokenClient {
  requestAccessToken(overrideConfig?: { prompt?: string }): void
}

interface TokenClientConfig {
  client_id: string
  scope: string
  prompt?: string
  callback: (response: TokenResponse) => void
  error_callback?: (error: { type: string; message?: string }) => void
}

declare global {
  interface GoogleNamespace {
    accounts: {
      oauth2: {
        initTokenClient: (config: TokenClientConfig) => TokenClient
        revoke: (token: string, done: () => void) => void
      }
    }
  }

  interface Window {
    google?: GoogleNamespace
  }
}

export interface TokenResponse {
  access_token: string
  expires_in: number
  scope: string
  token_type: string
  error?: string
  error_description?: string
}

export interface UserInfo {
  sub: string
  name: string
  given_name?: string
  family_name?: string
  email: string
  picture?: string
}

let scriptReady: Promise<void> | null = null

function waitForGSI(): Promise<void> {
  if (scriptReady) return scriptReady
  scriptReady = new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve()
    const start = Date.now()
    const interval = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(interval)
        resolve()
      } else if (Date.now() - start > 10_000) {
        clearInterval(interval)
        scriptReady = null
        reject(new Error("Google Identity Services failed to load"))
      }
    }, 50)
  })
  return scriptReady
}

function getClientId(): string {
  const id = import.meta.env.VITE_GOOGLE_CLIENT_ID
  if (!id) {
    throw new Error(
      "Missing VITE_GOOGLE_CLIENT_ID. Create sheetboard/.env.local with your OAuth client ID."
    )
  }
  return id
}

export async function requestToken(
  opts: { silent?: boolean } = {}
): Promise<TokenResponse> {
  await waitForGSI()
  return new Promise<TokenResponse>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: getClientId(),
      scope: SCOPES,
      callback: (response) => {
        if (response.error) {
          reject(
            new Error(
              response.error_description || response.error || "Auth failed"
            )
          )
          return
        }
        resolve(response)
      },
      error_callback: (err) => {
        reject(new Error(err?.message || err?.type || "Auth failed"))
      },
    })

    const config: { prompt?: string } = {}
    if (opts.silent) config.prompt = ""
    client.requestAccessToken(config)
  })
}

export async function fetchUserInfo(accessToken: string): Promise<UserInfo> {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error(`userinfo failed: ${res.status}`)
  }
  return res.json()
}

export async function revokeToken(accessToken: string): Promise<void> {
  try {
    await waitForGSI()
  } catch {
    return
  }
  return new Promise<void>((resolve) => {
    window.google!.accounts.oauth2.revoke(accessToken, () => resolve())
  })
}
