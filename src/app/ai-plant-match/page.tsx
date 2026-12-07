import PlantMatchQuiz from "./plant-match-quiz";
import { Sparkles, ListChecks, Clock } from "lucide-react";
import "./plant-match.css";

export const metadata = {
  title: "AI Plant Match | PlantWISE",
  description:
    "Discover plants that complement your space, lifestyle and budget.",
};

export default function AIPlantMatchPage() {
  return (
    <main className="pm-page">
      <section className="pm-hero">
        <div className="pm-hero-content">
          <div className="pm-eyebrow">
            <Sparkles size={19} />
            <span>AI-POWERED PLANT DISCOVERY</span>
          </div>

          <h1>AI Plant Match</h1>

          <p className="pm-tagline">
            The right plant for your world.
          </p>

          <p className="pm-description">
            Every plant is unique. So are you.
            Discover plants that complement your space,
            lifestyle and budget with our intelligent
            matching technology.
          </p>

          <div className="pm-hero-meta">
            <span>
              <ListChecks size={18} />
              7 simple questions
            </span>

            <span>
              <Clock size={18} />
              Around 2 minutes
            </span>
          </div>
        </div>

        <div
          className="pm-hero-image"
          role="img"
          aria-label="Decorative botanical plant arrangement"
        />
      </section>
      <PlantMatchQuiz />
    </main>
  );
}
