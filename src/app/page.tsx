
import Link from "next/link";
import { Truck, Sprout, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <>
      {/* Main Hero Banner */}
      <section className="home-hero">
        <div className="home-hero-content">

          {/* PlantWISE Brand */}
          <div className="home-hero-brand">
  <span>PlantWISE</span>
  <img
    src="/images/Front%20page/plantwise-leaf.png"
    alt=""
    className="home-hero-brand-icon"
  />
</div>

          {/* Main Heading */}
          <h1>
            Find the right
            <br />
            plants for <span>your space</span>
          </h1>

          {/* Description */}
          <p>
            Discover affordable, healthy plants for your home,
            office and garden, with AI-powered recommendations
            and expert care guidance.
          </p>

          {/* Hero Buttons */}
          <div className="home-hero-actions">
            <Link
              href="/ai-search"
              className="home-hero-primary"
            >
              <Sparkles size={19} strokeWidth={2} aria-hidden="true" />
              <span>Try AI Plant Search</span>
              <ArrowRight size={20} strokeWidth={2} aria-hidden="true" />
            </Link>

            <Link
              href="/products"
              className="home-hero-secondary"
            >
              Shop Plants
            </Link>
          </div>

          {/* Benefits */}
          <div className="home-hero-benefits">

            {/* UK Delivery */}
            <div className="home-hero-benefit">
              <Truck
                size={32}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <div>
                <strong>UK Delivery</strong>
                <small>Fast &amp; reliable</small>
              </div>
            </div>

            {/* Sustainable */}
            <div className="home-hero-benefit">
              <Sprout
                size={32}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <div>
                <strong>Sustainable</strong>
                <small>Greener choices</small>
              </div>
            </div>

            {/* Quality Plants */}
            <div className="home-hero-benefit">
              <ShieldCheck
                size={32}
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <div>
                <strong>Quality plants</strong>
                <small>Healthy &amp; fresh</small>
              </div>
            </div>

          </div>
        </div>
      </section>
    </>
  );
}


