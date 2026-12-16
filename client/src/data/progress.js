const storageKey = 'labquest.progress.v1'

export function readProgress() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) || '{"results":[]}')
    return { results: Array.isArray(saved.results) ? saved.results : [] }
  } catch {
    return { results: [] }
  }
}

export function saveProgress(progress) {
  window.localStorage.setItem(storageKey, JSON.stringify(progress))
}
