import Link from "next/link";
import { requireAdmin } from "@/lib/auth/server";
import styles from "./admin.module.css";

export default async function AdminDashboard() {
  const { user } = await requireAdmin();

  return (
    <section className={styles.dashboard}>
      <div className={styles.header}>
        <div>
          <span className={styles.badge}>
            Administrator
          </span>

          <h1>PlantWISE Admin Dashboard</h1>

          <p>Manage your PlantWISE store.</p>
        </div>

        <Link href="/" className={styles.button}>
          View Store
        </Link>
      </div>

      <div className={styles.welcome}>
        <h2>Welcome, Administrator</h2>
        <p>{user.email}</p>
        <p>You are signed in with administrator access.</p>
      </div>

      <div className={styles.grid}>
        <article className={styles.card}>
          <span>🌿</span>
          <h2>Product Management</h2>
          <p>Manage products, prices and availability.</p>
          <small>Coming soon</small>
        </article>

        <article className={styles.card}>
          <span>📦</span>
          <h2>Order Management</h2>
          <p>Manage customer orders and delivery status.</p>
          <small>Coming soon</small>
        </article>

        <article className={styles.card}>
          <span>👥</span>
          <h2>Customer Management</h2>
          <p>Manage registered customer accounts.</p>
          <small>Coming soon</small>
        </article>

        <article className={styles.card}>
          <span>📊</span>
          <h2>Store Analytics</h2>
          <p>Monitor store performance and activity.</p>
          <small>Coming soon</small>
        </article>
      </div>
    </section>
  );
}