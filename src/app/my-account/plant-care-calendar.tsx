"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Droplets,
  Sprout,
  Scissors,
  Flower2,
  Plus,
  CheckCircle2,
  Trash2,
} from "lucide-react";

type Plant = {
  id: string;
  plant_name: string;
  nickname: string | null;
  location: string | null;
  watering_interval_days: number | null;
  last_watered_at: string | null;
};

type Reminder = {
  id: string;
  plant_id: string;
  reminder_type: string;
  due_date: string;
  is_completed: boolean;
  automatic?: boolean;
};

type CareLog = {
  id: string;
  plant_id: string;
  care_type: string;
  performed_at: string;
};

type Props = {
  plants: Plant[];
  onWatered: (id: string, date: string) => void;
  refreshKey: number;
};

const careTypes = [
  "watering",
  "fertilising",
  "repotting",
  "pruning",
  "other",
];

const careLabels: Record<string, string> = {
  watering: "Watering",
  fertilising: "Fertilising",
  repotting: "Repotting",
  pruning: "Pruning",
  other: "Other care",
};

const careIcons = {
  watering: Droplets,
  fertilising: Sprout,
  repotting: Flower2,
  pruning: Scissors,
  other: CalendarDays,
};

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  const date = value.length === 10
    ? new Date(`${value}T00:00:00`)
    : new Date(value);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function PlantCareCalendar({
  plants,
  onWatered,
  refreshKey,
}: Props) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [history, setHistory] = useState<CareLog[]>([]);
  const [tab, setTab] = useState<
    "upcoming" | "overdue" | "completed"
  >("upcoming");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [plantId, setPlantId] = useState("");
  const [careType, setCareType] = useState("watering");
  const [dueDate, setDueDate] = useState(dateKey(new Date()));

  async function loadCalendar() {
    const response = await fetch("/api/my-plants/reminders", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load calendar.");
    }

    setReminders(data.reminders ?? []);
    setHistory(data.history ?? []);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function initialiseCalendar() {
      try {
        const response = await fetch("/api/my-plants/reminders", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load calendar.");
        }

        if (!controller.signal.aborted) {
          setReminders(data.reminders ?? []);
          setHistory(data.history ?? []);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load calendar."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void initialiseCalendar();

    return () => controller.abort();
  }, [refreshKey]);

  const today = dateKey(new Date());

  const automaticTasks: Reminder[] = plants.flatMap(plant => {
    if (
      !plant.last_watered_at ||
      !plant.watering_interval_days
    ) return [];

    const next = new Date(plant.last_watered_at);

    next.setDate(
      next.getDate() + plant.watering_interval_days
    );

    return [{
      id: `auto-${plant.id}`,
      plant_id: plant.id,
      reminder_type: "watering",
      due_date: dateKey(next),
      is_completed: false,
      automatic: true,
    }];
  });

  const tasks = [
    ...reminders.filter(r => !r.is_completed),
    ...automaticTasks,
  ]
    .filter(task => plants.some(p => p.id === task.plant_id))
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const upcoming = tasks.filter(task => task.due_date >= today);
  const overdue = tasks.filter(task => task.due_date < today);

  const visibleHistory = history.filter(log =>
    plants.some(p => p.id === log.plant_id)
  );

  const visibleTasks = tab === "overdue" ? overdue : upcoming;

  function plantName(id: string) {
    const plant = plants.find(p => p.id === id);

    return plant?.nickname || plant?.plant_name || "Plant";
  }

  async function request(
    url: string,
    method: string,
    body?: object
  ) {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to complete action.");
    }

    return data;
  }

  async function performAction(
    action: () => Promise<void>,
    successMessage: string
  ) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await action();
      setMessage(successMessage);

      try {
        await loadCalendar();
      } catch {
        setError("Action saved, but calendar refresh failed.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  async function addReminder(event: FormEvent) {
    event.preventDefault();

    await performAction(async () => {
      await request("/api/my-plants/reminders", "POST", {
        plant_id: plantId,
        reminder_type: careType,
        due_date: dueDate,
      });

      setShowForm(false);
      setPlantId("");
      setCareType("watering");
      setDueDate(today);
    }, "Reminder added successfully.");
  }

  async function completeTask(task: Reminder) {
    await performAction(async () => {
      if (task.automatic) {
        const data = await request(
          "/api/my-plants/water",
          "POST",
          { id: task.plant_id }
        );

        onWatered(task.plant_id, data.last_watered_at);
      } else {
        const data = await request(
          "/api/my-plants/reminders",
          "PATCH",
          { id: task.id }
        );

        if (task.reminder_type === "watering") {
          onWatered(task.plant_id, data.completed_at);
        }
      }
    }, "Care task completed successfully.");
  }

  async function removeReminder(id: string) {
    if (!window.confirm("Remove this reminder?")) return;

    await performAction(async () => {
      await request(
        `/api/my-plants/reminders?id=${encodeURIComponent(id)}`,
        "DELETE"
      );
    }, "Reminder removed successfully.");
  }

  return (
    <section className="pw-care-calendar">
      <div className="pw-care-header">
        <div>
          <h2>
            <CalendarDays size={26} />
            Care Calendar
          </h2>
          <p>
            Organise your plant care routine and upcoming tasks.
          </p>
        </div>

        <button
          type="button"
          className="pw-care-add"
          disabled={!plants.length || busy}
          onClick={() => setShowForm(!showForm)}
        >
          <Plus size={18} />
          Add Reminder
        </button>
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

      {showForm && (
        <form className="pw-address-form" onSubmit={addReminder}>
          <h3>New Care Reminder</h3>

          <div className="pw-address-form-grid">
            <label>
              Select Plant
              <select
                required
                value={plantId}
                onChange={e => setPlantId(e.target.value)}
              >
                <option value="">Choose a plant</option>
                {plants.map(plant => (
                  <option key={plant.id} value={plant.id}>
                    {plant.nickname || plant.plant_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Care Type
              <select
                value={careType}
                onChange={e => setCareType(e.target.value)}
              >
                {careTypes.map(type => (
                  <option key={type} value={type}>
                    {careLabels[type]}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Due Date
              <input
                type="date"
                required
                min={today}
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </label>
          </div>

          <div className="pw-address-form-actions">
            <button
              type="submit"
              className="pw-address-save"
              disabled={busy}
            >
              Save Reminder
            </button>

            <button
              type="button"
              className="pw-address-cancel"
              disabled={busy}
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="pw-care-tabs">
        {([
          ["upcoming", "Upcoming", upcoming.length],
          ["overdue", "Overdue", overdue.length],
          ["completed", "Completed", visibleHistory.length],
        ] as const).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
            <span>{count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading care calendar...</p>
      ) : tab === "completed" ? (
        <div className="pw-care-list">
          {visibleHistory.map(log => (
            <article key={log.id} className="pw-care-task">
              <div className="pw-care-task-icon">
                <CheckCircle2 size={24} />
              </div>

              <div className="pw-care-task-info">
                <strong>{plantName(log.plant_id)}</strong>
                <span>{careLabels[log.care_type]}</span>
                <small>{formatDate(log.performed_at)}</small>
              </div>

              <span className="pw-care-completed">Completed</span>
            </article>
          ))}

          {!visibleHistory.length && (
            <p className="pw-care-empty">
              No completed care tasks yet.
            </p>
          )}
        </div>
      ) : (
        <div className="pw-care-list">
          {visibleTasks.map(task => {
            const Icon =
              careIcons[
                task.reminder_type as keyof typeof careIcons
              ] || CalendarDays;

            return (
              <article key={task.id} className="pw-care-task">
                <div className="pw-care-task-icon">
                  <Icon size={24} />
                </div>

                <div className="pw-care-task-info">
                  <strong>{plantName(task.plant_id)}</strong>
                  <span>{careLabels[task.reminder_type]}</span>
                  <small>
                    {formatDate(task.due_date)}
                    {task.automatic ? " · Automatic schedule" : ""}
                  </small>
                </div>

                <div className="pw-care-task-actions">
                  <button
                    type="button"
                    className="pw-care-done"
                    disabled={busy}
                    onClick={() => completeTask(task)}
                  >
                    <CheckCircle2 size={16} />
                    Mark as Done
                  </button>

                  {!task.automatic && (
                    <button
                      type="button"
                      className="pw-care-remove"
                      aria-label="Remove reminder"
                      disabled={busy}
                      onClick={() => removeReminder(task.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}

          {!visibleTasks.length && (
            <p className="pw-care-empty">
              {tab === "overdue"
                ? "No overdue care tasks."
                : "No upcoming care tasks."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
