"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  BookOpen,
  Plus,
  Camera,
  CalendarDays,
  Pencil,
  Trash2,
  CheckCircle2,
  Loader2,
} from "lucide-react";

type Plant = {
  id: string;
  plant_name: string;
  nickname: string | null;
};

type Entry = {
  id: string;
  plant_id: string;
  plant_name: string;
  nickname: string | null;
  title: string;
  notes: string | null;
  entry_date: string;
  photo_url: string | null;
};

function today() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function emptyForm() {
  return {
    plant_id: "",
    title: "",
    notes: "",
    entry_date: today(),
  };
}

function formatDate(value: string) {
  return new Date(value + "T00:00:00")
    .toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
}

export default function PlantGrowthJournal({
  plants,
}: {
  plants: Plant[];
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadEntries() {
    setLoading(true);

    try {
      const response = await fetch(
        "/api/my-plants/journal",
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load journal.");
      }

      setEntries(data.entries ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load journal."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function initialiseEntries() {
      try {
        const response = await fetch(
          "/api/my-plants/journal",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load journal.");
        }

        if (!controller.signal.aborted) {
          setEntries(data.entries ?? []);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load journal."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void initialiseEntries();

    return () => controller.abort();
  }, [plants.length]);

  useEffect(() => {
    if (!preview) return;

    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function resetForm() {
    setForm(emptyForm());
    setPhoto(null);
    setPreview("");
    setEditingId(null);
    setShowForm(false);
  }

  function startNew() {
    resetForm();
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function startEdit(entry: Entry) {
    setForm({
      plant_id: entry.plant_id,
      title: entry.title,
      notes: entry.notes ?? "",
      entry_date: entry.entry_date,
    });

    setEditingId(entry.id);
    setPhoto(null);
    setPreview("");
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function selectPhoto(file: File | null) {
    setError("");
    setPhoto(null);
    setPreview("");

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"]
        .includes(file.type)
    ) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size === 0 || file.size > 4 * 1024 * 1024) {
      setError("Photo must be no larger than 4 MB.");
      return;
    }

    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  async function saveEntry(event: FormEvent) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    let savedId = editingId;

    try {
      const response = await fetch(
        "/api/my-plants/journal",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            id: editingId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save entry.");
      }

      savedId = data.entry.id;

      if (photo) {
        const upload = new FormData();

        upload.append("entry_id", savedId!);
        upload.append("photo", photo);

        const photoResponse = await fetch(
          "/api/my-plants/journal/photo",
          {
            method: "POST",
            body: upload,
          }
        );

        const photoData = await photoResponse.json()
          .catch(() => null);

        if (!photoResponse.ok) {
          throw new Error(
            "Entry saved, but photo upload failed. " +
            (photoData?.error || "Please try again.")
          );
        }
      }

      setMessage(
        editingId
          ? "Journal entry updated successfully."
          : "Journal entry added successfully."
      );

      resetForm();
      await loadEntries();

    } catch (err) {
      if (savedId) {
        setEditingId(savedId);
        await loadEntries();
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save entry."
      );

    } finally {
      setBusy(false);
    }
  }

  async function removeEntry(id: string) {
    if (busy) return;

    if (!window.confirm(
      "Remove this journal entry and its photo?"
    )) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/my-plants/journal?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to remove entry.");
      }

      if (editingId === id) resetForm();

      setMessage("Journal entry removed successfully.");
      await loadEntries();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove entry."
      );
    } finally {
      setBusy(false);
    }
  }

  const visibleEntries = entries.filter(
    entry => plants.some(p => p.id === entry.plant_id) &&
      (filter === "all" || entry.plant_id === filter)
  );

  return (
    <section className="pw-growth-journal">
      <div className="pw-care-header">
        <div>
          <h2>
            <BookOpen size={26} />
            Plant Growth Journal
          </h2>
          <p>
            Capture your plants&apos; progress and celebrate their growth.
          </p>
        </div>

        <button
          type="button"
          className="pw-journal-primary"
          disabled={!plants.length || busy}
          onClick={startNew}
        >
          <Plus size={19} />
          Add Journal Entry
        </button>
      </div>

      {message && (
        <div className="pw-journal-success" role="status">
          <CheckCircle2 size={19} />
          {message}
        </div>
      )}

      {error && (
        <p className="pw-address-error" role="alert">
          {error}
        </p>
      )}

      {showForm && (
        <form
          className="pw-journal-form"
          onSubmit={saveEntry}
        >
          <h3>
            {editingId ? "Edit Journal Entry" : "New Journal Entry"}
          </h3>

          <div className="pw-journal-form-grid">
            <label>
              Select Plant
              <select
                required
                disabled={busy || Boolean(editingId)}
                value={form.plant_id}
                onChange={e => setForm({
                  ...form,
                  plant_id: e.target.value,
                })}
              >
                <option value="">Choose a plant</option>

                {plants.map(plant => (
                  <option key={plant.id} value={plant.id}>
                    {plant.nickname
                      ? `${plant.nickname} — ${plant.plant_name}`
                      : plant.plant_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Entry Date
              <input
                type="date"
                required
                disabled={busy}
                value={form.entry_date}
                onChange={e => setForm({
                  ...form,
                  entry_date: e.target.value,
                })}
              />
            </label>
          </div>

          <label>
            Entry Title
            <input
              required
              maxLength={150}
              disabled={busy}
              placeholder="e.g. My first growth update"
              value={form.title}
              onChange={e => setForm({
                ...form,
                title: e.target.value,
              })}
            />
          </label>

          <label>
            Growth Notes
            <textarea
              rows={4}
              maxLength={3000}
              disabled={busy}
              placeholder="Describe new leaves, growth or changes in your plant..."
              value={form.notes}
              onChange={e => setForm({
                ...form,
                notes: e.target.value,
              })}
            />
          </label>

          <label className="pw-journal-upload">
            <Camera size={30} />

            <strong>
              {editingId ? "Replace Growth Photo" : "Add Growth Photo"}
            </strong>

            <small>JPG, PNG or WEBP · Maximum 4 MB</small>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={e => selectPhoto(
                e.target.files?.[0] ?? null
              )}
            />

            {preview && (
              <img src={preview} alt="Selected photo preview" />
            )}
          </label>

          <div className="pw-journal-actions">
            <button
              type="submit"
              className="pw-journal-primary"
              disabled={busy}
            >
              {busy && <Loader2 size={18} className="pw-ai-spinner" />}
              {busy ? "Saving..." : "Save Entry"}
            </button>

            <button
              type="button"
              className="pw-journal-secondary"
              disabled={busy}
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="pw-journal-toolbar">
        <select
          aria-label="Filter journal by plant"
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="all">All Plants</option>

          {plants.map(plant => (
            <option key={plant.id} value={plant.id}>
              {plant.nickname || plant.plant_name}
            </option>
          ))}
        </select>

        <span>
          {visibleEntries.length}{" "}
          {visibleEntries.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {loading ? (
        <p>Loading journal...</p>
      ) : !visibleEntries.length ? (
        <div className="pw-journal-empty">
          <BookOpen size={38} />
          <h3>No journal entries yet</h3>
          <p>Start recording your plants&apos; growth and progress.</p>
        </div>
      ) : (
        <div className="pw-journal-timeline">
          {visibleEntries.map(entry => (
            <article
              className="pw-journal-entry"
              key={entry.id}
            >
              {entry.photo_url && (
                <img
                  className="pw-journal-photo"
                  src={entry.photo_url}
                  alt={entry.title}
                  loading="lazy"
                />
              )}

              <div className="pw-journal-entry-content">
                <div className="pw-journal-date">
                  <CalendarDays size={16} />
                  {formatDate(entry.entry_date)}
                </div>

                <h3>{entry.title}</h3>

                <span className="pw-journal-plant">
                  {entry.nickname
                    ? `${entry.nickname} — ${entry.plant_name}`
                    : entry.plant_name}
                </span>

                {entry.notes && <p>{entry.notes}</p>}

                <div className="pw-journal-entry-actions">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => startEdit(entry)}
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    type="button"
                    className="pw-journal-remove"
                    disabled={busy}
                    onClick={() => removeEntry(entry.id)}
                  >
                    <Trash2 size={16} />
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
