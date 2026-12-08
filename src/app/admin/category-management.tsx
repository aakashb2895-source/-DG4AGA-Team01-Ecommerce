"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { AdminCategory } from "@/lib/admin/types";

import styles from "./admin.module.css";

export default function CategoryManagement() {
  const [categories, setCategories] =
    useState<AdminCategory[]>([]);

  const [editing, setEditing] =
    useState<AdminCategory | null>(null);

  const [name, setName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          "/api/admin/categories",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load categories."
          );
        }

        if (!controller.signal.aborted) {
          setCategories(result.categories);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load categories."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadCategories();

    return () => controller.abort();
  }, [refresh]);

  function createCategory() {
    setEditing(null);
    setName("");
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function editCategory(category: AdminCategory) {
    setEditing(category);
    setName(category.name);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  async function saveCategory(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    const categoryName = name.trim();

    if (
      categoryName.length < 2 ||
      categoryName.length > 80
    ) {
      setError(
        "Category name must contain 2 to 80 characters."
      );
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/admin/categories",
        {
          method: editing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: categoryName,
            ...(editing ? { id: editing.id } : {}),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to save category."
        );
      }

      setMessage(
        editing
          ? "Category updated successfully."
          : "Category created successfully."
      );

      setEditing(null);
      setName("");
      setShowForm(false);
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.management}>
      <article className={styles.panel}>
        <div className={styles.header}>
          <div>
            <h2>Product categories</h2>
            <p>
              {categories.length} categories in the catalogue
            </p>
          </div>

          <button
            type="button"
            className={styles.button}
            onClick={createCategory}
            disabled={loading || saving}
          >
            + Add category
          </button>
        </div>

        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}

        {message && (
          <p role="status" className={styles.success}>
            {message}
          </p>
        )}

        {showForm && (
          <form
            onSubmit={saveCategory}
            className={styles.managementForm}
          >
            <h2>
              {editing
                ? "Edit category"
                : "Create category"}
            </h2>

            <div className={styles.formGrid}>
              <label>
                Category name

                <input
                  value={name}
                  minLength={2}
                  maxLength={80}
                  required
                  disabled={saving}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                />
              </label>
            </div>

            <div
              className={styles.toolbar}
              style={{ marginTop: 20 }}
            >
              <button
                type="submit"
                className={styles.button}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save category"}
              </button>

              <button
                type="button"
                className={styles.secondaryButton}
                disabled={saving}
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p role="status">Loading categories...</p>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Category name</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>{category.name}</td>

                    <td>
                      {new Date(
                        category.created_at
                      ).toLocaleDateString("en-GB")}
                    </td>

                    <td>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        disabled={saving}
                        onClick={() =>
                          editCategory(category)
                        }
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {categories.length === 0 && !error && (
              <p>No categories found.</p>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
