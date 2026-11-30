import Link from "next/link";
import Image from "next/image";

import {
  Sparkles,
  ArrowUpRight,
  Clock,
  ListChecks,
  ShieldCheck,
} from "lucide-react";

import "./home-plant-match.css";

export default function HomePlantMatch() {
  return (
    <section
      className="home-pm-section"
      aria-labelledby="home-pm-heading"
    >
      <div className="home-pm-content">

        <div className="home-pm-text">

          <div className="home-pm-eyebrow">
            <Sparkles size={17} />
            YOUR PERSONALISED PLANT FINDER
          </div>

          <h2 id="home-pm-heading">
            Meet your <span>perfect plant.</span>
          </h2>

          <p className="home-pm-subtitle">
            Made for your space. Matched to your lifestyle.
          </p>

          <div className="home-pm-divider" />

          <p className="home-pm-description">
            Discover your ideal plants with our
            intelligent plant matching experience.
          </p>

          <div className="home-pm-features">
            <span>
              <ListChecks size={18} />
              7 simple questions
            </span>

            <span>
              <Clock size={18} />
              Around 2 minutes
            </span>
          </div>

          <Link
            href="/ai-plant-match"
            className="home-pm-button"
          >
            Find My Plant
            <ArrowUpRight size={19} />
          </Link>

          <div className="home-pm-privacy">
            <ShieldCheck size={15} />
            Free to use · No account required
          </div>

        </div>

        <div className="home-pm-image-wrap">
          <Image
            src="/images/Front%20page/ai-plant-match.webp"
            alt="A collection of beautiful indoor plants"
            fill
            className="home-pm-image"
            sizes="(max-width: 768px) 100vw, 40vw"
          />
        </div>

      </div>
    </section>
  );
}
