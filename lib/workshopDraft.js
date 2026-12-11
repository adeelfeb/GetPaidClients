export const WORKSHOP_DRAFT_KEY = 'gpc-workshop-register-draft'

export function saveWorkshopDraft(draft) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(WORKSHOP_DRAFT_KEY, JSON.stringify(draft))
  } catch {
    /* ignore */
  }
}

export function loadWorkshopDraft() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(WORKSHOP_DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

export function clearWorkshopDraft() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(WORKSHOP_DRAFT_KEY)
  } catch {
    /* ignore */
  }
}
