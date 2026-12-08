"use client";

import { useState, type FormEvent } from "react";
import {
  Sparkles,
  Droplets,
  Sun,
  Sprout,
  Flower2,
  MessageCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

type Plant = {
  id: string;
  plant_name: string;
  nickname: string | null;
};

type Advice = {
  title: string;
  summary: string;
  recommendations: {
    action: string;
    explanation: string;
  }[];
  caution: string;
};

const topics = [
  { id: "general", label: "General Care", icon: Sprout },
  { id: "watering", label: "Watering Advice", icon: Droplets },
  { id: "lighting", label: "Light & Placement", icon: Sun },
  { id: "health", label: "Plant Health", icon: Sprout },
  { id: "fertilising", label: "Fertilising", icon: Flower2 },
  { id: "repotting", label: "Repotting", icon: Flower2 },
  { id: "custom", label: "Ask a Question", icon: MessageCircle },
];

export default function PlantCareAssistant({
  plants,
}: {
  plants: Plant[];
}) {
  const [plantId, setPlantId] = useState("");
  const [topic, setTopic] = useState("general");
  const [question, setQuestion] = useState("");
  const [advice, setAdvice] = useState<Advice | null>(null);
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedPlant = plants.find(p => p.id === plantId);

  async function getAdvice(event: FormEvent) {
    event.preventDefault();

    if (busy || !selectedPlant) return;

    setBusy(true);
    setError("");
    setAdvice(null);

    try {
      const response = await fetch("/api/my-plants/ai-care", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          plant_id: plantId,
          topic,
          question: question.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to generate advice."
        );
      }

      setAdvice(data.advice);
      setModel(data.model);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate advice."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="pw-plant-ai">
      <div className="pw-care-header">
        <div>
          <h2>
            <Sparkles size={26} />
            AI Plant Care Assistant
          </h2>
          <p>
            Get personalised care advice and understand
            what your plants need to thrive.
          </p>
        </div>
      </div>

      {!plants.length ? (
        <p className="pw-care-empty">
          Add a plant to your collection to receive
          personalised AI care advice.
        </p>
      ) : (
        <form className="pw-ai-form" onSubmit={getAdvice}>
          <label className="pw-ai-label">
            Select Your Plant
            <select
              required
              disabled={busy}
              value={plantId}
              onChange={e => {
                setPlantId(e.target.value);
                setAdvice(null);
                setError("");
              }}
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

          <p className="pw-ai-label">
            What would you like help with?
          </p>

          <div className="pw-ai-topics">
            {topics.map(item => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={topic === item.id}
                  className={
                    "pw-ai-topic " +
                    (topic === item.id ? "active" : "")
                  }
                  onClick={() => {
                    setTopic(item.id);
                    setAdvice(null);
                    setError("");
                  }}
                >
                  <Icon size={23} />
                  {item.label}
                </button>
              );
            })}
          </div>

          <label className="pw-ai-label">
            {topic === "custom"
              ? "Your Question"
              : "Additional Information (Optional)"}

            <textarea
              value={question}
              disabled={busy}
              required={topic === "custom"}
              maxLength={1000}
              rows={4}
              placeholder="Describe your plant's condition or ask a question..."
              onChange={e => {
                setQuestion(e.target.value);
                setAdvice(null);
              }}
            />
          </label>

          <small className="pw-ai-counter">
            {question.length}/1000 characters
          </small>

          <p className="pw-ai-disclaimer">
            Your question and relevant plant care information
            are sent to Gemini. Do not include personal or
            sensitive information.
          </p>

          <button
            type="submit"
            className="pw-ai-submit"
            disabled={
              busy ||
              !selectedPlant ||
              (topic === "custom" && !question.trim())
            }
          >
            {busy ? (
              <>
                <Loader2 size={19} className="pw-ai-spinner" />
                Generating advice...
              </>
            ) : (
              <>
                <Sparkles size={19} />
                Get AI Advice
              </>
            )}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="pw-address-error">
          {error}
        </p>
      )}

      {advice && selectedPlant && (
        <div className="pw-ai-result" aria-live="polite">
          <div className="pw-ai-result-header">
            <Sparkles size={23} />
            <div>
              <h3>{advice.title}</h3>
              <small>Generated by Gemini · {model}</small>
            </div>
          </div>

          <p>{advice.summary}</p>

          <h4>Recommended Actions</h4>

          {advice.recommendations.map((item, index) => (
            <article className="pw-ai-recommendation" key={index}>
              <span className="pw-ai-number">
                {index + 1}
              </span>

              <div>
                <h4>{item.action}</h4>
                <p>{item.explanation}</p>
              </div>
            </article>
          ))}

          {advice.caution && (
            <div className="pw-ai-caution">
              <AlertCircle size={20} />
              <p>{advice.caution}</p>
            </div>
          )}

          <small className="pw-ai-disclaimer">
            AI-generated guidance may be inaccurate.
            Your existing care schedule has not been changed.
          </small>
        </div>
      )}
    </section>
  );
}
