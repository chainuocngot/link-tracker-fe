const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"

async function readJsonOrThrow(response) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || "Request failed")
  }
  return data
}

export async function fetchLinks() {
  const response = await fetch(`${API_BASE}/api/links`)
  return readJsonOrThrow(response)
}

export async function createLink(payload) {
  const response = await fetch(`${API_BASE}/api/links`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  return readJsonOrThrow(response)
}

export async function fetchLinkEvents(linkId, limit = 30) {
  const response = await fetch(
    `${API_BASE}/api/links/${linkId}/events?limit=${limit}`,
  )
  return readJsonOrThrow(response)
}
