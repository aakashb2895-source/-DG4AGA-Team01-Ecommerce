"use client";

import { useEffect, useState, type FormEvent } from "react";
import PlantCareCalendar from "./plant-care-calendar";
import PlantCareAssistant from "./plant-care-assistant";
import PlantGrowthJournal from "./plant-growth-journal";
import {
  Sprout,
  Plus,
  Pencil,
  Trash2,
  Droplets,
  MapPin,
  CalendarDays,
  CheckCircle2,
  Search,
} from "lucide-react";

type Product = {
  id: string;
  name: string;
  image_url: string | null;
};

type Plant = {
  id: string;
  product_id: string | null;
  plant_name: string;
  nickname: string | null;
  image_url: string | null;
  location: string | null;
  acquired_date: string | null;
  watering_interval_days: number | null;
  last_watered_at: string | null;
  notes: string | null;
};

const emptyForm = {
  product_id: "",
  plant_name: "",
  nickname: "",
  location: "",
  acquired_date: "",
  watering_interval_days: "",
  notes: "",
};

function formatDate(value: string | null) {
  if (!value) return "Not recorded";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getWateringSchedule(plant: Plant) {
  if (!plant.watering_interval_days) {
    return {
      next: null,
      status: "No schedule",
      style: "neutral",
    };
  }

  if (!plant.last_watered_at) {
    return {
      next: null,
      status: "Not recorded",
      style: "neutral",
    };
  }

  const next = new Date(plant.last_watered_at);
  next.setHours(0, 0, 0, 0);
  next.setDate(
    next.getDate() + plant.watering_interval_days
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (next.getTime() < today.getTime()) {
    return {
      next: next.toISOString(),
      status: "Overdue",
      style: "overdue",
    };
  }

  if (next.getTime() === today.getTime()) {
    return {
      next: next.toISOString(),
      status: "Due today",
      style: "due",
    };
  }

  return {
    next: next.toISOString(),
    status: "Up to date",
    style: "current",
  };
}

export default function MyPlantCollection() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [calendarRefresh, setCalendarRefresh] = useState(0);

  function refreshCalendar() {
    setCalendarRefresh(previous => previous + 1);
  }

  function updateWateringDate(id: string, date: string) {
    setPlants(previous =>
      previous.map(plant =>
        plant.id === id
          ? { ...plant, last_watered_at: date }
          : plant
      )
    );
  }
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [mode, setMode] = useState<"catalogue" | "custom">("catalogue");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [catalogueError, setCatalogueError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function initialisePlants() {
      try {
        const response = await fetch("/api/my-plants", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load plants.");
        }

        if (!controller.signal.aborted) {
          setPlants(data.plants ?? []);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Unable to load plants.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    async function initialiseCatalogue() {
      try {
        const response = await fetch("/api/my-plants/catalogue", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load catalogue.");
        }

        if (!controller.signal.aborted) {
          setProducts(data.products ?? []);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setCatalogueError(err instanceof Error ? err.message : "Unable to load catalogue.");
        }
      }
    }

    void initialisePlants();
    void initialiseCatalogue();

    return () => controller.abort();
  }, []);

  function openNewForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
    setMode("catalogue");
    setSearch("");
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function editPlant(plant: Plant) {
    setForm({
      product_id: plant.product_id ?? "",
      plant_name: plant.plant_name,
      nickname: plant.nickname ?? "",
      location: plant.location ?? "",
      acquired_date: plant.acquired_date ?? "",
      watering_interval_days:
        plant.watering_interval_days?.toString() ?? "",
      notes: plant.notes ?? "",
    });

    setEditingId(plant.id);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function selectProduct(product: Product) {
    setForm((previous) => ({
      ...previous,
      product_id: product.id,
      plant_name: product.name,
    }));
  }

  async function savePlant(event: FormEvent) {
    event.preventDefault();

    if (busy) return;

    if (!editingId && mode === "catalogue" && !form.product_id) {
      setError("Please select a plant from the catalogue.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/my-plants", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: editingId,
          product_id: form.product_id || null,
          watering_interval_days:
            form.watering_interval_days
              ? Number(form.watering_interval_days)
              : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save plant.");
      }

      setPlants((previous) =>
        editingId
          ? previous.map((plant) =>
              plant.id === editingId ? data.plant : plant
            )
          : [data.plant, ...previous]
      );

      setMessage(
        editingId
          ? "Plant updated successfully."
          : "Plant added to your collection."
      );

      closeForm();
      refreshCalendar();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save plant."
      );
    } finally {
      setBusy(false);
    }
  }

  async function markAsWatered(id: string) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/my-plants/water", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to record watering."
        );
      }

      setPlants(previous =>
        previous.map(plant =>
          plant.id === id
            ? {
                ...plant,
                last_watered_at: data.last_watered_at,
              }
            : plant
        )
      );

      setMessage("Watering recorded successfully.");
      refreshCalendar();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to record watering."
      );
    } finally {
      setBusy(false);
    }
  }

  async function deletePlant(id: string) {
    if (busy) return;

    if (!window.confirm(
      "Remove this plant and its associated care records?"
    )) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/my-plants?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to remove plant.");
      }

      setPlants((previous) =>
        previous.filter((plant) => plant.id !== id)
      );

      if (editingId === id) closeForm();

      setMessage("Plant removed from your collection.");
      refreshCalendar();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove plant."
      );
    } finally {
      setBusy(false);
    }
  }

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="pw-plants-panel">

      <div className="pw-address-heading">
        <Sprout size={30} />
        <div>
          <h1>My Plant Collection</h1>
          <p>
            Manage your plants, track their growth and organise
            your plant care routine.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="pw-address-error">{error}</p>
      )}

      {message && (
        <p role="status" className="pw-address-success">
          <CheckCircle2 size={18} />
          {message}
        </p>
      )}

      <div className="pw-plants-summary">
        <div>
          <Sprout size={25} />
          <strong>{plants.length}</strong>
          <span>My Plants</span>
        </div>
        <div>
          <Droplets size={25} />
          <strong>
            {plants.filter(p => p.watering_interval_days).length}
          </strong>
          <span>Watering Schedules</span>
        </div>
        <div>
          <MapPin size={25} />
          <strong>
            {new Set(plants.map(p => p.location).filter(Boolean)).size}
          </strong>
          <span>Plant Locations</span>
        </div>
      </div>

      {loading ? (
        <p>Loading your plant collection...</p>
      ) : (
        <div className="pw-plants-grid">

          {plants.map((plant) => (
            <article key={plant.id} className="pw-plant-card">

              <div className="pw-plant-image">
                {plant.image_url ? (
                  <img
                    src={plant.image_url}
                    alt={plant.plant_name}
                    loading="lazy"
                  />
                ) : (
                  <Sprout size={55} />
                )}
              </div>

              <div className="pw-plant-card-body">
                <h3>{plant.nickname || plant.plant_name}</h3>

                {plant.nickname && <p>{plant.plant_name}</p>}

                <div className="pw-plant-details">
                  {plant.location && (
                    <span>
                      <MapPin size={15} />
                      {plant.location}
                    </span>
                  )}

                  {plant.watering_interval_days && (
                    <span>
                      <Droplets size={15} />
                      Water every {plant.watering_interval_days}{" "}
                      {plant.watering_interval_days === 1
                        ? "day"
                        : "days"}
                    </span>
                  )}

                  {plant.acquired_date && (
                    <span>
                      <CalendarDays size={15} />
                      Added: {plant.acquired_date}
                    </span>
                  )}
                </div>

                {plant.notes && (
                  <p className="pw-plant-notes">{plant.notes}</p>
                )}

                <div className="pw-watering-panel">
                  <h4>
                    <Droplets size={18} />
                    Watering Schedule
                  </h4>

                  <div className="pw-watering-row">
                    <span>Last Watered</span>
                    <strong>
                      {formatDate(plant.last_watered_at)}
                    </strong>
                  </div>

                  <div className="pw-watering-row">
                    <span>Next Watering</span>
                    <strong>
                      {getWateringSchedule(plant).next
                        ? formatDate(
                            getWateringSchedule(plant).next
                          )
                        : "Not scheduled"}
                    </strong>
                  </div>

                  <div className="pw-watering-row">
                    <span>Status</span>
                    <strong
                      className={
                        "pw-watering-status " +
                        getWateringSchedule(plant).style
                      }
                    >
                      {getWateringSchedule(plant).status}
                    </strong>
                  </div>

                  <button
                    type="button"
                    className="pw-water-button"
                    disabled={busy}
                    onClick={() => markAsWatered(plant.id)}
                  >
                    <Droplets size={17} />
                    Mark as Watered
                  </button>
                </div>

                <div className="pw-address-actions">
                  <button
                    disabled={busy}
                    onClick={() => editPlant(plant)}
                  >
                    <Pencil size={15} /> Edit
                  </button>

                  <button
                    disabled={busy}
                    className="pw-address-delete"
                    onClick={() => deletePlant(plant.id)}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            </article>
          ))}

          {!showForm && (
            <button
              type="button"
              className="pw-address-add"
              disabled={busy}
              onClick={openNewForm}
            >
              <Plus size={32} />
              <strong>Add New Plant</strong>
              <small>Grow your personal plant collection</small>
            </button>
          )}
        </div>
      )}

      {showForm && (
        <form className="pw-address-form" onSubmit={savePlant}>

          <h2>{editingId ? "Edit Plant" : "Add New Plant"}</h2>

          {!editingId && (
            <div className="pw-order-filters">
              <button
                type="button"
                disabled={busy}
                className={mode === "catalogue" ? "active" : ""}
                onClick={() => {
                  setMode("catalogue");
                  setForm({ ...emptyForm });
                }}
              >
                Choose from PlantWISE Catalogue
              </button>

              <button
                type="button"
                disabled={busy}
                className={mode === "custom" ? "active" : ""}
                onClick={() => {
                  setMode("custom");
                  setForm({ ...emptyForm });
                }}
              >
                Add My Own Plant
              </button>
            </div>
          )}

          {!editingId && mode === "catalogue" && (
            <>
              {catalogueError && (
                <p role="alert">{catalogueError}</p>
              )}

              <div className="pw-plant-search">
                <Search size={18} />
                <input
                  placeholder="Search for a plant..."
                  aria-label="Search plant catalogue"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <div className="pw-plant-picker">
                {filteredProducts.map(product => (
                  <button
                    key={product.id}
                    type="button"
                    disabled={busy}
                    className={
                      form.product_id === product.id ? "selected" : ""
                    }
                    aria-pressed={form.product_id === product.id}
                    onClick={() => selectProduct(product)}
                  >
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <Sprout size={30} />
                    )}
                    <span>{product.name}</span>
                  </button>
                ))}

                {!filteredProducts.length && (
                  <p>No matching plants found.</p>
                )}
              </div>
            </>
          )}

          <div className="pw-address-form-grid">

            <label>
              Plant Name *
              <input
                required
                maxLength={150}
                value={form.plant_name}
                readOnly={!editingId && mode === "catalogue"}
                onChange={e => setForm({
                  ...form, plant_name: e.target.value
                })}
              />
            </label>

            <label>
              Nickname
              <input
                maxLength={150}
                placeholder="Give your plant a name"
                value={form.nickname}
                onChange={e => setForm({
                  ...form, nickname: e.target.value
                })}
              />
            </label>

            <label>
              Location
              <input
                maxLength={200}
                placeholder="e.g. Living room"
                value={form.location}
                onChange={e => setForm({
                  ...form, location: e.target.value
                })}
              />
            </label>

            <label>
              Acquired Date
              <input
                type="date"
                value={form.acquired_date}
                onChange={e => setForm({
                  ...form, acquired_date: e.target.value
                })}
              />
            </label>

            <label>
              Watering Interval (days)
              <input
                type="number"
                min="1"
                max="365"
                placeholder="e.g. 7"
                value={form.watering_interval_days}
                onChange={e => setForm({
                  ...form, watering_interval_days: e.target.value
                })}
              />
            </label>

            <label>
              Personal Notes
              <textarea
                rows={4}
                maxLength={3000}
                placeholder="Write something about your plant..."
                value={form.notes}
                onChange={e => setForm({
                  ...form, notes: e.target.value
                })}
              />
            </label>
          </div>

          <div className="pw-address-form-actions">
            <button
              type="submit"
              className="pw-address-save"
              disabled={busy}
            >
              {busy ? "Saving..." : "Save Plant"}
            </button>

            <button
              type="button"
              className="pw-address-cancel"
              disabled={busy}
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!loading && (
        <PlantCareCalendar
          plants={plants}
          onWatered={updateWateringDate}
          refreshKey={calendarRefresh}
        />
      )}

      {!loading && (
        <>
          <PlantCareAssistant plants={plants} />
          <PlantGrowthJournal plants={plants} />
        </>
      )}
    </div>
  );
}
