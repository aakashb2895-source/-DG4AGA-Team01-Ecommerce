
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { trackAiSearch } from "@/lib/analytics/ai-search";
import { Bot, Send, MessageCircle, X } from "lucide-react";

export default function PlantChatbot() {
  const worker = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const toggleRef = useRef(null);
  const pending = useRef(false);
  const mounted = useRef(false);
  const searchId = useRef(0);
  const analyticsEventId = useRef(null);
  const submittedQuestion = useRef("");

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm your PlantWISE assistant. Tell me your budget, preferred plant type, lighting, watering or care requirements.",
    },
  ]);

  function addMessage(text, plants = []) {
    setMessages((previous) => [
      ...previous,
      { role: "assistant", text, plants },
    ]);
  }

  useEffect(() => {
    mounted.current = true;

    const aiWorker = new Worker(
      new URL("./worker.js", import.meta.url),
      { type: "module" }
    );

    worker.current = aiWorker;

    aiWorker.onmessage = (event) => {
      const data = event.data;

      if (data.type === "progress") return;

      if (
        !mounted.current ||
        !pending.current ||
        data.searchId !== searchId.current
      ) {
        return;
      }

      if (data.type === "result") {
        pending.current = false;

        const plants = data.ranked || [];

        if (analyticsEventId.current) {
          void trackAiSearch(
            analyticsEventId.current,
            "chatbot",
            submittedQuestion.current,
            plants
          );
        }

        if (plants.length === 0) {
          addMessage(
            "No plants match your requirements. Try changing your budget or preferences."
          );
        } else {
          addMessage(
            "Here are the plants from our live catalogue that best match your requirements:",
            plants
          );
        }

        setLoading(false);
      }

      if (data.type === "error") {
        pending.current = false;
        setLoading(false);

        addMessage(
          data.message ||
          "Unable to complete your search. Please try again."
        );
      }
    };

    aiWorker.onerror = () => {
      if (!mounted.current || !pending.current) return;

      pending.current = false;
      setLoading(false);
      addMessage("AI search is unavailable. Please reload and try again.");
    };

    return () => {
      mounted.current = false;
      pending.current = false;
      aiWorker.terminate();
      worker.current = null;
    };
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [messages, loading, open]);

  function closeChat() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  async function sendMessage(event) {
    event.preventDefault();

    const question = input.trim();

    if (!question || pending.current || !worker.current) {
      return;
    }

    setMessages((previous) => [
      ...previous,
      { role: "user", text: question },
    ]);

    setInput("");

    // Ask for clarification for vague requests.
    if (
      /^(hi|hello|hey|help|plants?|recommend plants?|show me plants?|something nice|any plant|cheap plants?|best plants?)[.!?]*$/i.test(
        question
      )
    ) {
      addMessage(
        "Could you tell me more? What is your budget, preferred plant type, lighting or care requirement?"
      );
      return;
    }

    pending.current = true;
    setLoading(true);

    const currentSearch = ++searchId.current;
    analyticsEventId.current =
      globalThis.crypto?.randomUUID?.() ?? null;
    submittedQuestion.current = question;

    try {
      // Fetch fresh Supabase catalogue data.
      const response = await fetch("/api/ai-products", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load the live plant catalogue.");
      }

      const catalogue = await response.json();

      if (
        !mounted.current ||
        currentSearch !== searchId.current
      ) {
        return;
      }

      if (!Array.isArray(catalogue.products)) {
        throw new Error("Invalid catalogue response.");
      }

      // Reuse the existing AI Search filtering and ranking.
      worker.current.postMessage({
        query: question,
        products: catalogue.products,
        ratingsAvailable: catalogue.ratings_available,
        searchId: currentSearch,
      });
    } catch (error) {
      if (!mounted.current) return;

      pending.current = false;
      setLoading(false);

      addMessage(
        error.message ||
        "Live product information is temporarily unavailable."
      );
    }
  }

  return (
    <div
      className="plant-chatbot-floating"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          closeChat();
        }
      }}
    >
      {open && (
        <section
          id="plantwise-chat-window"
          className="plant-chatbot"
          aria-label="PlantWISE AI chatbot"
        >
          <div className="plant-chatbot-header">
            <Bot size={25} aria-hidden="true" />

            <div>
              <h2>PlantWISE AI Chatbot</h2>
              <p>Find your perfect plant</p>
            </div>

            <button
              type="button"
              className="plant-chatbot-close"
              onClick={closeChat}
              aria-label="Close chatbot"
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>

          <div
            className="plant-chatbot-messages"
            role="log"
            aria-live="polite"
            aria-label="Chat messages"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`plant-chatbot-message ${message.role}`}
              >
                <p>{message.text}</p>

                {message.plants?.map((plant) => (
                  <Link
                    key={plant.id}
                    href={`/products/${plant.id}`}
                    className="plant-chatbot-product"
                  >
                    {plant.image && (
                      <img
                        src={plant.image}
                        alt={plant.name}
                        className="plant-chatbot-product-image"
                      />
                    )}

                    <div>
                      <strong>{plant.name}</strong>

                      <p>
                        {plant.short_description ||
                          plant.description}
                      </p>

                      <span>
                        £{Number(plant.price).toFixed(2)}
                      </span>

                      <small>{plant.category}</small>

                      <small>
                        {Number(plant.stock_quantity) > 0
                          ? `${plant.stock_quantity} in stock`
                          : "Out of stock"}
                      </small>

                      <small>
                        {plant.rating != null
                          ? `Rating: ${plant.rating}/5`
                          : "Rating unavailable"}
                      </small>

                      <span className="plant-chatbot-view">
                        View product →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ))}

            {loading && (
              <div
                className="plant-chatbot-message assistant"
                role="status"
              >
                Searching the live plant catalogue...
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            className="plant-chatbot-form"
            onSubmit={sendMessage}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              placeholder="e.g. Low-light plants under £10"
              aria-label="Your message"
              disabled={loading}
              maxLength={500}
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              <Send size={20} aria-hidden="true" />
            </button>
          </form>

          <p className="plant-chatbot-note">
            Recommendations use live catalogue information.
            Check plant safety and care before purchasing.
          </p>
        </section>
      )}

      <button
        ref={toggleRef}
        type="button"
        className="plant-chatbot-toggle"
        onClick={() => {
          if (open) closeChat();
          else setOpen(true);
        }}
        aria-label={open ? "Close plant chatbot" : "Open plant chatbot"}
        aria-expanded={open}
        aria-controls={open ? "plantwise-chat-window" : undefined}
      >
        {open ? (
          <X size={26} aria-hidden="true" />
        ) : (
          <MessageCircle size={26} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
