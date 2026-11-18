
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send } from "lucide-react";
import PRODUCTS from "../../data/plants.json";

export default function PlantChatbot() {
  const worker = useRef(null);
  const bottomRef = useRef(null);
  const pending = useRef(false);
  const mounted = useRef(false);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [catalogueError, setCatalogueError] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm your PlantWISE assistant. Tell me about your space, lighting conditions, or plant preferences.",
    },
  ]);

  // Initialise the existing AI Search worker.
  useEffect(() => {
    mounted.current = true;

    const aiWorker = new Worker(
      new URL("./worker.js", import.meta.url),
      { type: "module" }
    );

    worker.current = aiWorker;

    aiWorker.onmessage = async (event) => {
      const data = event.data;

      // Model download progress is handled by the worker.
      if (data.type === "progress") {
        return;
      }

      if (data.type === "result" && pending.current) {
        pending.current = false;

        const rankedPlants = data.ranked || [];

        if (rankedPlants.length === 0) {
          if (!mounted.current) return;

          setMessages((previous) => [
            ...previous,
            {
              role: "assistant",
              text: "I couldn't find a strong match. Could you describe your needs differently?",
            },
          ]);

          setLoading(false);
          return;
        }

        try {
          // Retrieve live product details from Supabase.
          const response = await fetch("/api/ai-products", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              names: rankedPlants.map((plant) => plant.name),
            }),
          });

          if (!response.ok) {
            throw new Error(
              "Unable to retrieve live catalogue products."
            );
          }

          const catalogue = await response.json();

          // Preserve AI ranking while using live product data.
          const liveProducts = rankedPlants
            .map((plant) => {
              const live = (catalogue.products || []).find(
                (item) =>
                  item.name.trim().toLowerCase() ===
                  plant.name.trim().toLowerCase()
              );

              if (!live) return null;

              return {
                ...live,
                description: plant.description,
                score: plant.score,
              };
            })
            .filter(Boolean);

          if (!mounted.current) return;

          setMessages((previous) => [
            ...previous,
            {
              role: "assistant",
              text: liveProducts.length
                ? "Here are some plants from our PlantWISE catalogue that may match your preferences:"
                : "I found possible matches, but they aren't currently available in our live catalogue.",
              plants: liveProducts,
            },
          ]);

          setCatalogueError("");
        } catch (error) {
          console.error(
            "Chatbot catalogue lookup:",
            error
          );

          if (!mounted.current) return;

          setCatalogueError(
            "Live product information is temporarily unavailable."
          );

          setMessages((previous) => [
            ...previous,
            {
              role: "assistant",
              text: "Sorry, I couldn't load the latest plant information. Please try again.",
            },
          ]);
        } finally {
          if (mounted.current) {
            setLoading(false);
          }
        }
      }

      if (data.type === "error" && pending.current) {
        pending.current = false;

        if (!mounted.current) return;

        setLoading(false);

        setMessages((previous) => [
          ...previous,
          {
            role: "assistant",
            text: "Sorry, I couldn't complete that search. Please try again.",
          },
        ]);
      }
    };

    return () => {
      mounted.current = false;
      pending.current = false;
      aiWorker.terminate();
      worker.current = null;
    };
  }, []);

  // Keep the latest chat message visible.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages, loading]);

  // Send a message to the AI model.
  function sendMessage(event) {
    event.preventDefault();

    const question = input.trim();

    if (!question || loading || !worker.current) {
      return;
    }

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: question,
      },
    ]);

    setInput("");
    setLoading(true);
    setCatalogueError("");
    pending.current = true;

    worker.current.postMessage({
      query: question,
      products: PRODUCTS,
    });
  }

  return (
    <section
      className="plant-chatbot"
      aria-label="PlantWISE chatbot"
    >
      {/* CHATBOT HEADER */}
      <div className="plant-chatbot-header">
        <Bot size={25} aria-hidden="true" />

        <div>
          <h2>PlantWISE AI Chatbot</h2>
          <p>Ask me to find plants for your space</p>
        </div>
      </div>

      {/* CHAT MESSAGES */}
      <div
        className="plant-chatbot-messages"
        aria-live="polite"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={`plant-chatbot-message ${message.role}`}
          >
            <p>{message.text}</p>

            {/* LIVE SUPABASE PRODUCT CARDS */}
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

                  <p>{plant.description}</p>

                  <span>
                    £{Number(plant.price).toFixed(2)}
                  </span>

                  <small>
                    {Number(plant.stock_quantity) > 0
                      ? `${plant.stock_quantity} in stock`
                      : "Out of stock"}
                  </small>

                  <span className="plant-chatbot-view">
                    View product →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ))}

        {/* LOADING MESSAGE */}
        {loading && (
          <div
            className="plant-chatbot-message assistant"
            role="status"
          >
            Searching for suitable plants...
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ERROR MESSAGE */}
      {catalogueError && (
        <p
          className="plant-chatbot-error"
          role="alert"
        >
          {catalogueError}
        </p>
      )}

      {/* CHAT INPUT */}
      <form
        className="plant-chatbot-form"
        onSubmit={sendMessage}
      >
        <input
          type="text"
          value={input}
          onChange={(event) =>
            setInput(event.target.value)
          }
          placeholder="Ask about indoor plants, sunlight, watering..."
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

      {/* DISCLAIMER */}
      <p className="plant-chatbot-note">
        Recommendations are based on catalogue descriptions.
        Check plant safety and care requirements before purchasing.
      </p>
    </section>
  );
}
