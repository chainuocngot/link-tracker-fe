/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react"
import {
  Bell,
  Copy,
  Eraser,
  ExternalLink,
  Link2,
  MousePointerClick,
  Pencil,
  Plus,
  Shield,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import {
  createLink,
  createWhitelistIp,
  deleteLink,
  deleteWhitelistIp,
  fetchLinkEvents,
  fetchLinks,
  fetchWhitelistIps,
  updateLink,
} from "./lib/api"

function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
}

function createInitialForm() {
  const today = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date())
  const defaultName = `Nhật ký ngày ${today}`

  return {
    name: defaultName,
    targetUrl: "",
    slug: slugify(defaultName),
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
  const [confirmDeleteLink, setConfirmDeleteLink] = useState(null)
  const [deletingLink, setDeletingLink] = useState(false)
  const [editingLink, setEditingLink] = useState(null)
  const [editForm, setEditForm] = useState({
    name: "",
    targetUrl: "",
    slug: "",
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [isSlugTouched, setIsSlugTouched] = useState(false)
  const [whitelistIps, setWhitelistIps] = useState([])
  const [whitelistLoading, setWhitelistLoading] = useState(true)
  const [ipForm, setIpForm] = useState({ ipAddress: "", note: "" })
  const [savingWhitelistIp, setSavingWhitelistIp] = useState(false)
  const [deletingWhitelistIpId, setDeletingWhitelistIpId] = useState("")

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

  async function loadWhitelistIps() {
    setWhitelistLoading(true)
    try {
      const data = await fetchWhitelistIps()
      setWhitelistIps(data)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setWhitelistLoading(false)
    }
  }

  useEffect(() => {
    loadLinks()
    loadWhitelistIps()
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
      setIsSlugTouched(false)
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

  async function handleDeleteLink() {
    if (!confirmDeleteLink) {
      return
    }

    setDeletingLink(true)
    try {
      await deleteLink(confirmDeleteLink.id)
      const remainingLinks = links.filter(
        (item) => item.id !== confirmDeleteLink.id,
      )
      setLinks(remainingLinks)
      setEvents([])
      if (selectedLink?.id === confirmDeleteLink.id) {
        setSelectedLink(remainingLinks[0] || null)
      }
      setConfirmDeleteLink(null)
      toast.success("Link deleted successfully")
    } catch (error) {
      toast.error(error.message)
    } finally {
      setDeletingLink(false)
    }
  }

  async function handleCreateWhitelistIp(event) {
    event.preventDefault()
    setSavingWhitelistIp(true)

    try {
      const payload = {
        ipAddress: ipForm.ipAddress.trim(),
        note: ipForm.note.trim(),
      }
      const created = await createWhitelistIp(payload)
      setWhitelistIps((current) => [created, ...current])
      setIpForm({ ipAddress: "", note: "" })
      toast.success("IP added to whitelist")
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSavingWhitelistIp(false)
    }
  }

  async function handleDeleteWhitelistIp(id) {
    setDeletingWhitelistIpId(id)
    try {
      await deleteWhitelistIp(id)
      setWhitelistIps((current) => current.filter((item) => item.id !== id))
      toast.success("Whitelist IP deleted")
    } catch (error) {
      toast.error(error.message)
    } finally {
      setDeletingWhitelistIpId("")
    }
  }

  function openEditLinkModal(link) {
    setEditingLink(link)
    setEditForm({
      name: link.name,
      targetUrl: link.targetUrl,
      slug: link.slug,
    })
  }

  async function handleUpdateLink(event) {
    event.preventDefault()
    if (!editingLink) {
      return
    }

    setSavingEdit(true)
    try {
      const payload = {
        name: editForm.name.trim(),
        targetUrl: editForm.targetUrl.trim(),
        slug: editForm.slug.trim() || undefined,
      }

      const updated = await updateLink(editingLink.id, payload)
      setLinks((current) =>
        current.map((item) => (item.id === editingLink.id ? updated : item)),
      )
      setSelectedLink((current) =>
        current?.id === editingLink.id ? updated : current,
      )
      setEditingLink(null)
      toast.success("Link updated successfully")
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSavingEdit(false)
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
                  onChange={(event) => {
                    const nextName = event.target.value
                    setForm((current) => ({
                      ...current,
                      name: nextName,
                      slug: isSlugTouched ? current.slug : slugify(nextName),
                    }))
                  }}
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
                  onChange={(event) => {
                    const nextSlug = event.target.value
                    setIsSlugTouched(nextSlug.trim().length > 0)
                    setForm((current) => ({
                      ...current,
                      slug: nextSlug,
                    }))
                  }}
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

        <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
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
              <>
                <div className="space-y-3 md:hidden">
                  {links.length === 0 && (
                    <div className="rounded-lg border border-border/70 bg-background/40 px-4 py-6 text-center text-sm text-muted-foreground">
                      No wrapped links yet.
                    </div>
                  )}
                  {links.map((link) => (
                    <article
                      key={link.id}
                      onClick={() => setSelectedLink(link)}
                      className={`rounded-lg border border-border/70 bg-background/40 p-4 ${
                        selectedLink?.id === link.id
                          ? "ring-2 ring-primary/40"
                          : ""
                      }`}
                    >
                      <div className="space-y-2 text-sm">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-muted-foreground">Name</span>
                          <span className="text-right font-medium text-foreground">
                            {link.name}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-muted-foreground">Clicks</span>
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            <MousePointerClick className="h-4 w-4 text-primary" />
                            {link.clickCount}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-muted-foreground">
                            Last Clicked
                          </span>
                          <span className="text-right font-medium text-foreground">
                            {formatDate(link.lastClickedAt)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end gap-2 border-t border-border/70 pt-3">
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
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-blue-300 bg-blue-50 text-blue-700 transition hover:bg-blue-100"
                          onClick={(event) => {
                            event.stopPropagation()
                            openEditLinkModal(link)
                          }}
                          title="Edit link"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-300 bg-red-50 text-red-700 transition hover:bg-red-100"
                          onClick={(event) => {
                            event.stopPropagation()
                            setConfirmDeleteLink(link)
                          }}
                          title="Delete link"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="hidden overflow-x-auto rounded-lg border border-border/70 md:block">
                  <table className="min-w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                          Name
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
                            colSpan={4}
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
                              <span className="font-medium truncate">
                                {link.name}
                              </span>
                            </div>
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
                              <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-blue-300 bg-blue-50 text-blue-700 transition hover:bg-blue-100"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  openEditLinkModal(link)
                                }}
                                title="Edit link"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-300 bg-red-50 text-red-700 transition hover:bg-red-100"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  setConfirmDeleteLink(link)
                                }}
                                title="Delete link"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <section className="rounded-2xl border border-border/60 bg-card/80 p-6 backdrop-blur">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-foreground">
                  IP Whitelist
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Whitelisted IP addresses are excluded from tracking and click
                  counters.
                </p>
              </div>
              <Shield className="mt-1 h-5 w-5 text-primary" />
            </div>

            <form
              className="mb-4 grid gap-3"
              onSubmit={handleCreateWhitelistIp}
            >
              <div className="grid gap-2">
                <label htmlFor="ipAddress" className="text-sm font-medium">
                  IP Address
                </label>
                <input
                  id="ipAddress"
                  value={ipForm.ipAddress}
                  onChange={(event) =>
                    setIpForm((current) => ({
                      ...current,
                      ipAddress: event.target.value,
                    }))
                  }
                  placeholder="192.168.1.10 or 2001:db8::1"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                  required
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="ipNote" className="text-sm font-medium">
                  Note (optional)
                </label>
                <input
                  id="ipNote"
                  value={ipForm.note}
                  onChange={(event) =>
                    setIpForm((current) => ({
                      ...current,
                      note: event.target.value,
                    }))
                  }
                  placeholder="Office IP, QA machine, internal monitor"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={savingWhitelistIp}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {savingWhitelistIp ? "Adding..." : "Add IP to Whitelist"}
              </button>
            </form>

            {whitelistLoading ? (
              <p className="text-sm text-muted-foreground">
                Loading whitelist IPs...
              </p>
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                  {whitelistIps.length === 0 && (
                    <div className="rounded-lg border border-border/70 bg-background/40 px-4 py-6 text-center text-sm text-muted-foreground">
                      No whitelisted IP yet.
                    </div>
                  )}
                  {whitelistIps.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-lg border border-border/70 bg-background/40 p-4"
                    >
                      <div className="space-y-2 text-sm">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-muted-foreground">
                            IP Address
                          </span>
                          <span className="text-right font-medium text-foreground">
                            {item.ipAddress}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-muted-foreground">Note</span>
                          <span className="text-right font-medium text-foreground">
                            {item.note || "-"}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end border-t border-border/70 pt-3">
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background transition hover:bg-accent disabled:opacity-60"
                          disabled={deletingWhitelistIpId === item.id}
                          onClick={() => handleDeleteWhitelistIp(item.id)}
                          title="Delete whitelisted IP"
                        >
                          <Eraser className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="hidden overflow-x-auto rounded-lg border border-border/70 md:block">
                  <table className="min-w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                          IP Address
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                          Note
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {whitelistIps.length === 0 && (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-6 text-center text-muted-foreground"
                          >
                            No whitelisted IP yet.
                          </td>
                        </tr>
                      )}
                      {whitelistIps.map((item) => (
                        <tr
                          key={item.id}
                          className="border-t border-border/70 bg-background/40"
                        >
                          <td className="px-4 py-3 font-medium">
                            {item.ipAddress}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.note || "-"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end">
                              <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background transition hover:bg-accent disabled:opacity-60"
                                disabled={deletingWhitelistIpId === item.id}
                                onClick={() => handleDeleteWhitelistIp(item.id)}
                                title="Delete whitelisted IP"
                              >
                                <Eraser className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </section>
      </div>

      {confirmDeleteLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-foreground">
              Delete wrapped link?
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This action cannot be undone. The link{" "}
              <span className="font-medium text-foreground">
                {confirmDeleteLink.name}
              </span>{" "}
              and all related click events will be permanently removed.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium transition hover:bg-accent"
                onClick={() => setConfirmDeleteLink(null)}
                disabled={deletingLink}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex h-10 items-center justify-center rounded-md bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
                onClick={handleDeleteLink}
                disabled={deletingLink}
              >
                {deletingLink ? "Deleting..." : "Delete Link"}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-foreground">
              Edit wrapped link
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Update link information below and save your changes.
            </p>

            <form className="mt-4 grid gap-3" onSubmit={handleUpdateLink}>
              <div className="grid gap-2">
                <label htmlFor="editName" className="text-sm font-medium">
                  Link Name
                </label>
                <input
                  id="editName"
                  value={editForm.name}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                  required
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="editTargetUrl" className="text-sm font-medium">
                  Destination URL
                </label>
                <input
                  id="editTargetUrl"
                  type="url"
                  value={editForm.targetUrl}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      targetUrl: event.target.value,
                    }))
                  }
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                  required
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="editSlug" className="text-sm font-medium">
                  Custom Slug
                </label>
                <input
                  id="editSlug"
                  value={editForm.slug}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      slug: event.target.value,
                    }))
                  }
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary"
                  required
                />
              </div>

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium transition hover:bg-accent"
                  onClick={() => setEditingLink(null)}
                  disabled={savingEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
                  disabled={savingEdit}
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}

export default App
