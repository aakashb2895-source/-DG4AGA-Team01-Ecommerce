"use client";

import { useState } from "react";
import PlantMatchResults from "./plant-match-results";
import {
  ArrowLeft,
  ArrowRight,
  House,
  Trees,
  Sprout,
  Sun,
  CloudSun,
  Cloud,
  Leaf,
  Droplet,
  Droplets,
  Flower2,
  Wallet,
  Sparkles,
  Check,
  Wind,
  Carrot,
  CircleHelp,
  Pencil,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import { questions } from "@/lib/plant-match/questions";

import type {
  PlantMatchAnswers,
  PlantMatchResponse,
} from "@/lib/plant-match/types";

const optionIcons = [
  [House, Trees, Sprout],
  [Cloud, CloudSun, Trees, Sun, CircleHelp],
  [Sprout, Leaf, Trees, CircleHelp],
  [Droplet, Droplets, Droplets, CircleHelp],
  [Sprout, Flower2, Trees, CircleHelp],
  [House, Trees, Wind, Flower2, Leaf, Carrot, Trees, Sparkles],
  [Wallet, Wallet, Wallet, Wallet, Pencil, CircleHelp],
];

export default function PlantMatchQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [customBudget, setCustomBudget] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PlantMatchResponse | null>(null);

  const question = questions[step];
  const selected = answers[question.id];

  const completed = questions.filter(
    (q) => Boolean(answers[q.id])
  ).length;

  const progress = Math.round(
    (completed / questions.length) * 100
  );

  const validBudget =
    Number.isFinite(Number(customBudget)) &&
    Number(customBudget) > 0;

  const canContinue =
    Boolean(selected) &&
    (
      question.id !== "budget" ||
      selected !== "custom" ||
      validBudget
    );

  function selectAnswer(value: string) {
    setAnswers((previous) => ({
      ...previous,
      [question.id]: value,
    }));

    setError("");
  }

  function restart() {
    setStep(0);
    setAnswers({});
    setCustomBudget("");
    setResult(null);
    setError("");
  }

  function editPreferences() {
    setResult(null);
    setStep(0);
    setError("");
  }

  async function submitAnswers() {
    setLoading(true);
    setError("");

    const budget =
      answers.budget === "any"
        ? null
        : answers.budget === "custom"
          ? Number(customBudget)
          : Number(answers.budget);

    const payload: PlantMatchAnswers = {
      location: answers.location,
      light: answers.light,
      experience: answers.experience,
      watering: answers.watering,
      size: answers.size,
      category: answers.category,
      budget,
    };

    try {
      const response = await fetch("/api/plant-match", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to find matching plants."
        );
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function nextQuestion() {
    if (!canContinue || loading) return;

    if (step < questions.length - 1) {
      setStep((previous) => previous + 1);
    } else {
      void submitAnswers();
    }
  }

  if (loading) {
    return (
      <section className="pm-quiz pm-loading" aria-live="polite">
        <LoaderCircle className="pm-spinner" size={48} />

        <h2>Finding your perfect plants...</h2>

        <p>
          We are analysing your preferences and matching
          them with our plant catalogue.
        </p>
      </section>
    );
  }

  if (result) {
    return (
      <PlantMatchResults
        result={result}
        onRestart={restart}
        onEdit={editPreferences}
        budget={
          answers.budget === "any"
            ? null
            : answers.budget === "custom"
              ? Number(customBudget)
              : Number(answers.budget)
        }
      />
    );
  }

  return (
    <section className="pm-quiz" id="plant-match-quiz">
      <div className="pm-journey-heading">
        <Sprout size={32} strokeWidth={1.5} aria-hidden="true" />
        <span>YOUR PERSONALISED PLANT JOURNEY</span>
      </div>
      <div className="pm-progress-header">
        <span>QUESTION {step + 1} OF {questions.length}</span>
        <span>{progress}% completed</span>
      </div>

      <div
        className="pm-progress-track"
        role="progressbar"
        aria-label="Questionnaire completion"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div
          className="pm-progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="pm-question" key={question.id}>
        <h2>{question.title}</h2>
        <p>{question.description}</p>

        <div
          className="pm-options"
          role="group"
          aria-label={question.title}
        >
          {question.options.map((option, index) => {
            const Icon =
              optionIcons[step]?.[index] || Sprout;

            const isSelected =
              selected === option.value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                className={
                  `pm-option${isSelected ? " pm-selected" : ""}`
                }
                onClick={() => selectAnswer(option.value)}
              >
                <div className="pm-option-top">
                  <Icon size={27} strokeWidth={1.6} />

                  <span className="pm-selection-circle">
                    {isSelected && <Check size={14} />}
                  </span>
                </div>

                <span className="pm-option-label">
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>

        {question.id === "budget" && selected === "custom" && (
          <div className="pm-custom-budget">
            <label htmlFor="pm-budget">
              Maximum budget (£)
            </label>

            <input
              id="pm-budget"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter your maximum budget"
              value={customBudget}
              onChange={(event) =>
                setCustomBudget(event.target.value)
              }
            />
          </div>
        )}
      </div>

      {error && (
        <p className="pm-error" role="alert">
          {error}
        </p>
      )}

      <div className="pm-navigation">
        <button
          type="button"
          className="pm-button pm-button-secondary"
          disabled={step === 0}
          onClick={() => {
            setStep((previous) => previous - 1);
            setError("");
          }}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <button
          type="button"
          className="pm-button pm-button-primary"
          disabled={!canContinue}
          onClick={nextQuestion}
        >
          {step === questions.length - 1
            ? "Find My Plants"
            : "Continue"}

          {step === questions.length - 1
            ? <Sparkles size={18} />
            : <ArrowRight size={18} />}
        </button>
      </div>

      <div className="pm-privacy">
        <ShieldCheck size={17} />
        Free to use · No account required
      </div>
    </section>
  );
}
