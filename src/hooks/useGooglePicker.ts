import { useCallback } from "react"
import { loadPicker } from "@/lib/gapi"
import { useAuthStore } from "@/store/authStore"

const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY

// drive.file only grants the app access to a picked file when the Picker is
// bound to the app's Cloud project via setAppId. The project number is the
// numeric prefix of the OAuth client id (<number>-xxx.apps.googleusercontent.com);
// allow an explicit override too. Without this, picked sheets 404.
const APP_ID =
  (import.meta.env.VITE_GOOGLE_APP_ID as string | undefined) ||
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.match(
    /^(\d+)-/
  )?.[1] ||
  ""

export interface PickerResult {
  sheetId: string
  title: string
}

interface GooglePickerNamespace {
  PickerBuilder: new () => PickerBuilder
  DocsView: new (viewId?: unknown) => DocsView
  ViewId: { SPREADSHEETS: unknown }
  Action: { PICKED: string; CANCEL: string }
  Feature: { NAV_HIDDEN: string; MULTISELECT_ENABLED: string }
}

interface PickerBuilder {
  addView(view: DocsView): PickerBuilder
  setOAuthToken(token: string): PickerBuilder
  setDeveloperKey(key: string): PickerBuilder
  setAppId(appId: string): PickerBuilder
  setCallback(cb: (data: PickerCallbackData) => void): PickerBuilder
  setTitle(title: string): PickerBuilder
  enableFeature(feature: string): PickerBuilder
  build(): { setVisible: (visible: boolean) => void }
}

interface DocsView {
  setIncludeFolders(include: boolean): DocsView
  setSelectFolderEnabled(enabled: boolean): DocsView
  setOwnedByMe(owned: boolean): DocsView
  setMode(mode: unknown): DocsView
}

interface PickerCallbackData {
  action: string
  docs?: Array<{ id: string; name: string; mimeType: string }>
}

declare global {
  interface GoogleNamespace {
    picker?: GooglePickerNamespace
  }
}

export function useGooglePicker() {
  const isAvailable = Boolean(API_KEY)

  const openPicker = useCallback(async (): Promise<PickerResult | null> => {
    if (!API_KEY) {
      throw new Error(
        "Missing VITE_GOOGLE_API_KEY. Add it to sheetboard/.env.local to enable the Google Picker."
      )
    }
    const token = await useAuthStore.getState().ensureFreshToken()
    await loadPicker()

    const picker = window.google?.picker
    if (!picker) {
      throw new Error("Google Picker failed to load")
    }

    return new Promise<PickerResult | null>((resolve) => {
      const view = new picker.DocsView(picker.ViewId.SPREADSHEETS)
        .setIncludeFolders(false)
        .setSelectFolderEnabled(false)

      let builder = new picker.PickerBuilder()
        .addView(view)
        .setOAuthToken(token)
        .setDeveloperKey(API_KEY)
        .setTitle("Pick a spreadsheet to use as a SheetBoard")
        .enableFeature(picker.Feature.NAV_HIDDEN)
      if (APP_ID) builder = builder.setAppId(APP_ID)
      const instance = builder
        .setCallback((data: PickerCallbackData) => {
          if (data.action === picker.Action.PICKED) {
            const doc = data.docs?.[0]
            if (doc) resolve({ sheetId: doc.id, title: doc.name })
            else resolve(null)
          } else if (data.action === picker.Action.CANCEL) {
            resolve(null)
          }
        })
        .build()
      instance.setVisible(true)
    })
  }, [])

  return { openPicker, isAvailable }
}
