/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react"
import {
  Bell,
  Copy,
  ExternalLink,
  Link2,
  MousePointerClick,
  Plus,
} from "lucide-react"
import { toast } from "sonner"
import { createLink, fetchLinkEvents, fetchLinks } from "./lib/api"

function createInitialForm() {
  const today = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date())

  return {
    name: `Nhật ký ngày ${today}`,
    targetUrl: "",
    slug: "",
  }
}

function formatDate(dateValue) {
  if (!dateValue) {
    return "-"
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(dateValue))
}

function App() {
  const [links, setLinks] = useState([])
  const [form, setForm] = useState(createInitialForm)
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [eventsLoading, setEventsLoading] = useState(false)
  const [events, setEvents] = useState([])
  const [selectedLink, setSelectedLink] = useState(null)

  const totalClicks = useMemo(
    () => links.reduce((sum, link) => sum + (link.clickCount || 0), 0),
    [links],
  )

  async function loadLinks() {
    setLoading(true)
    try {
      const data = await fetchLinks()
      setLinks(data)
      if (data.length > 0) {
        setSelectedLink((current) => current || data[0])
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadEvents(linkId) {
    setEventsLoading(true)
    try {
      const data = await fetchLinkEvents(linkId)
      setEvents(data.events || [])
    } catch (error) {
      toast.error(error.message)
    } finally {
      setEventsLoading(false)
    }
  }

  useEffect(() => {
    loadLinks()
  }, [])

  useEffect(() => {
    if (selectedLink?.id) {
      loadEvents(selectedLink.id)
    }
  }, [selectedLink])

  async function handleCreateLink(event) {
    event.preventDefault()

    setCreating(true)
    try {
      const payload = {
        name: form.name.trim(),
        targetUrl: form.targetUrl.trim(),
        slug: form.slug.trim() || undefined,
      }
      const created = await createLink(payload)
      setForm(createInitialForm())
      setLinks((current) => [created, ...current])
      setSelectedLink(created)
      toast.success("Wrapped link created successfully")
    } catch (error) {
      toast.error(error.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleCopy(text) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Link copied to clipboard")
    } catch {
      toast.error("Could not copy this link in your browser")
    }
  }

  return (
    <main className="min-h-screen bg-page px-4 py-8 sm:px-6 lg:px-12">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <section className="animate-in rounded-2xl border border-border/50 bg-card/70 p-6 shadow-lg backdrop-blur md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="mb-3 inline-flex rounded-full bg-secondary/70 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-secondary-foreground">
                Sticker Track Dashboard
              </span>
              <h1 className="font-display text-3xl tracking-tight text-foreground md:text-4xl">
                Track clicks, redirect users, notify Discord
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
                Create wrapped links, monitor click counts and timestamps, and
                receive a Discord webhook alert on every visit.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-border/60 bg-background/70 p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Total Links
                </p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {links.length}
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/70 p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Total Clicks
                </p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {totalClicks}
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-border/60 bg-background/70 p-4 md:col-span-1">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Discord
                </p>
                <div className="mt-2 flex items-center gap-2 text-sm font-medium text-foreground">
                  <Bell className="h-4 w-4 text-primary" />
                  Webhook configured via environment
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          <section className="animate-in-delayed rounded-2xl border border-border/60 bg-card/80 p-6 backdrop-blur">
            <div className="mb-4">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Add Wrapped Link
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter a destination URL and optional custom slug to generate a
                tracked redirect endpoint.
              </p>
            </div>
            <form className="grid gap-4" onSubmit={handleCreateLink}>
              <div className="grid gap-2">
                <label htmlFor="name" className="text-sm font-medium">
                  Link Name
                </label>
                <input
                  id="name"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Landing page campaign A"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                  required
                />
              </div>
              <div className="grid gap-2">
                <label htmlFor="targetUrl" className="text-sm font-medium">
                  Destination URL
                </label>
                <input
                  id="targetUrl"
                  type="url"
                  value={form.targetUrl}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      targetUrl: event.target.value,
                    }))
                  }
                  placeholder="https://example.com/offer"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                  required
                />
              </div>
              <div className="grid gap-2">
                <label htmlFor="slug" className="text-sm font-medium">
                  Custom Slug (optional)
                </label>
                <input
                  id="slug"
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      slug: event.target.value,
                    }))
                  }
                  placeholder="campaign-q2"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                />
                <p className="text-xs text-muted-foreground">
                  Allowed format: lowercase letters, numbers, dash. Length: 4-64
                  characters.
                </p>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60 sm:w-fit"
              >
                <Plus className="h-4 w-4" />
                {creating ? "Creating..." : "Create Wrapped Link"}
              </button>
            </form>
          </section>

          <section className="animate-in-delayed-2 rounded-2xl border border-border/60 bg-card/80 p-6 backdrop-blur">
            <div className="mb-4">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Recent Click Events
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedLink
                  ? `Showing events for: ${selectedLink.name}`
                  : "Select a link in the table below to load recent events."}
              </p>
            </div>
            <div className="space-y-3">
              {eventsLoading && (
                <p className="text-sm text-muted-foreground">
                  Loading event data...
                </p>
              )}
              {!eventsLoading && events.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No click events available for this link yet.
                </p>
              )}
              {!eventsLoading &&
                events.map((eventItem) => (
                  <div
                    key={eventItem.id}
                    className="rounded-lg border border-border/70 bg-background/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(eventItem.clickedAt)}
                      </p>
                      <span className="inline-flex rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold text-foreground">
                        {eventItem.ipAddress || "Unknown IP"}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {eventItem.userAgent || "Unknown user agent"}
                    </p>
                  </div>
                ))}
            </div>
          </section>
        </section>

        <section>
          <section className="rounded-2xl border border-border/60 bg-card/80 p-6 backdrop-blur">
            <div className="mb-4">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Wrapped Links
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Click a row to view events. Use action buttons to copy or open
                the wrapped URL.
              </p>
            </div>
            {loading ? (
              <p className="text-sm text-muted-foreground">
                Loading wrapped links...
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border/70">
                <table className="min-w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Name
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Wrapped URL
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Clicks
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Last Clicked
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {links.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-6 text-center text-muted-foreground"
                        >
                          No wrapped links yet.
                        </td>
                      </tr>
                    )}
                    {links.map((link) => (
                      <tr
                        key={link.id}
                        onClick={() => setSelectedLink(link)}
                        className={`cursor-pointer border-t border-border/70 transition hover:bg-muted/40 ${
                          selectedLink?.id === link.id
                            ? "bg-muted/80"
                            : "bg-background/40"
                        }`}
                      >
                        <td className="px-4 py-3 align-middle">
                          <div className="flex items-center gap-2">
                            <Link2 className="h-4 w-4 text-primary" />
                            <span className="font-medium">{link.name}</span>
                          </div>
                        </td>
                        <td className="max-w-[280px] truncate px-4 py-3 text-xs sm:text-sm">
                          {link.wrappedUrl}
                        </td>
                        <td className="px-4 py-3 align-middle">
                          <div className="flex items-center gap-2 text-sm">
                            <MousePointerClick className="h-4 w-4 text-primary" />
                            {link.clickCount}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {formatDate(link.lastClickedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background transition hover:bg-accent"
                              onClick={(event) => {
                                event.stopPropagation()
                                handleCopy(link.wrappedUrl)
                              }}
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-secondary/80 text-secondary-foreground transition hover:bg-secondary"
                              onClick={(event) => {
                                event.stopPropagation()
                                window.open(
                                  link.wrappedUrl,
                                  "_blank",
                                  "noopener,noreferrer",
                                )
                              }}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>
      </div>
    </main>
  )
}

export default App
