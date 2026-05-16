// Minimal loader for the Google API JS client (gapi).
// SheetBoard only uses gapi for the Google Picker — the Sheets API is hit
// directly via fetch in `lib/sheets.ts`.

interface GapiNamespace {
  load: (api: string, callback: () => void) => void
}

declare global {
  interface Window {
    gapi?: GapiNamespace
  }
}

let gapiScriptReady: Promise<void> | null = null
let pickerReady: Promise<void> | null = null

export function loadGapi(): Promise<void> {
  if (gapiScriptReady) return gapiScriptReady
  gapiScriptReady = new Promise<void>((resolve, reject) => {
    if (window.gapi) return resolve()
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-sb="gapi"]'
    )
    if (existing) {
      existing.addEventListener("load", () => resolve())
      existing.addEventListener("error", () =>
        reject(new Error("Failed to load gapi"))
      )
      return
    }
    const script = document.createElement("script")
    script.src = "https://apis.google.com/js/api.js"
    script.async = true
    script.defer = true
    script.dataset.sb = "gapi"
    script.addEventListener("load", () => resolve())
    script.addEventListener("error", () =>
      reject(new Error("Failed to load gapi"))
    )
    document.head.appendChild(script)
  }).catch((e) => {
    gapiScriptReady = null
    throw e
  })
  return gapiScriptReady
}

export async function loadPicker(): Promise<void> {
  if (pickerReady) return pickerReady
  await loadGapi()
  pickerReady = new Promise<void>((resolve) => {
    window.gapi!.load("picker", () => resolve())
  })
  return pickerReady
}
