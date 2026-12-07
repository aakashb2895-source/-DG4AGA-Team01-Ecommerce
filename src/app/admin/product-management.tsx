"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import type {
  AdminProduct,
  AdminCategory,
} from "@/lib/admin/types";

import styles from "./admin.module.css";

const emptyProduct = {
  name: "",
  category_id: "",
  description: "",
  short_description: "",
  origin: "",
  size: "",
  care: "",
  light_requirements: "",
  watering: "",
  soil_type: "",
  care_level: "",
  price: "",
  stock_quantity: "0",
  image_url: "",
  is_active: true,
};

const textFields = [
  ["name", "Product name"],
  ["description", "Description"],
  ["short_description", "Short description"],
  ["origin", "Origin"],
  ["size", "Size"],
  ["care", "Care instructions"],
  ["light_requirements", "Light requirements"],
  ["watering", "Watering"],
  ["soil_type", "Soil type"],
  ["care_level", "Care level"],
  ["image_url", "Image URL"],
] as const;

export default function ProductManagement() {
  const [products, setProducts] =
    useState<AdminProduct[]>([]);

  const [categories, setCategories] =
    useState<AdminCategory[]>([]);

  const [form, setForm] = useState(emptyProduct);

  const [editing, setEditing] =
    useState<AdminProduct | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const responses = await Promise.all([
          fetch(`/api/admin/products?page=${page}`, {
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch("/api/admin/categories", {
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);

        const [productData, categoryData] =
          await Promise.all(
            responses.map((response) => response.json())
          );

        if (!responses[0].ok || !responses[1].ok) {
          throw new Error(
            productData.error ||
            categoryData.error ||
            "Unable to load catalogue."
          );
        }

        if (!controller.signal.aborted) {
          setProducts(productData.products);
          setCategories(categoryData.categories);
          setTotal(productData.total ?? 0);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load catalogue."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [page, refresh]);

  function createProduct() {
    setEditing(null);
    setForm(emptyProduct);
    setMessage("");
    setError("");
    setShowForm(true);
  }

  function editProduct(product: AdminProduct) {
    setEditing(product);

    setForm({
      name: product.name,
      category_id: product.category_id,
      description: product.description ?? "",
      short_description: product.short_description ?? "",
      origin: product.origin ?? "",
      size: product.size ?? "",
      care: product.care ?? "",
      light_requirements: product.light_requirements ?? "",
      watering: product.watering ?? "",
      soil_type: product.soil_type ?? "",
      care_level: product.care_level ?? "",
      price: String(product.price),
      stock_quantity: String(product.stock_quantity),
      image_url: product.image_url ?? "",
      is_active: product.is_active,
    });

    setMessage("");
    setError("");
    setShowForm(true);
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/products", {
        method: editing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          stock_quantity: Number(form.stock_quantity),
          ...(editing
            ? {
                id: editing.id,
                expected_updated_at: editing.updated_at,
                expected_stock_quantity: editing.stock_quantity,
              }
            : {}),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to save product."
        );
      }

      setMessage(
        editing
          ? "Product updated successfully."
          : "Product created successfully."
      );

      setShowForm(false);
      setEditing(null);
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save product."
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
            <h2>Product catalogue</h2>
            <p>{total} products in the catalogue</p>
          </div>

          <button
            type="button"
            className={styles.button}
            onClick={createProduct}
            disabled={saving || loading}
          >
            + Add product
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
            onSubmit={saveProduct}
            className={styles.managementForm}
          >
            <h2>
              {editing ? "Edit product" : "Create product"}
            </h2>

            <div className={styles.formGrid}>
              {textFields.map(([key, label]) => (
                <label key={key}>
                  {label}

                  <input
                    value={form[key]}
                    required={key === "name"}
                    maxLength={
                      key === "name" ? 120 :
                      key === "image_url" ? 2000 : 1000
                    }
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        [key]: event.target.value,
                      }))
                    }
                  />
                </label>
              ))}

              <label>
                Category

                <select
                  required
                  value={form.category_id}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      category_id: event.target.value,
                    }))
                  }
                >
                  <option value="">Select category</option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Price (£)

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.price}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      price: event.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Stock quantity

                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.stock_quantity}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      stock_quantity: event.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    is_active: event.target.checked,
                  }))
                }
              />
              Active and visible in storefront
            </label>

            <div className={styles.toolbar}>
              <button
                className={styles.button}
                type="submit"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save product"}
              </button>

              <button
                className={styles.secondaryButton}
                type="button"
                disabled={saving}
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p role="status">Loading products...</p>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.name}</td>

                    <td>
                      {categories.find(
                        (category) =>
                          category.id === product.category_id
                      )?.name ?? "Unknown"}
                    </td>

                    <td>
                      £{Number(product.price).toFixed(2)}
                    </td>

                    <td>{product.stock_quantity}</td>

                    <td>
                      {product.is_active
                        ? "Active"
                        : "Inactive"}
                    </td>

                    <td>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        disabled={saving}
                        onClick={() => editProduct(product)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {products.length === 0 && (
              <p>No products found.</p>
            )}
          </div>
        )}

        <div className={styles.pagination}>
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={page <= 1 || loading || saving}
            onClick={() => setPage((value) => value - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {Math.max(1, Math.ceil(total / 50))}
          </span>

          <button
            type="button"
            className={styles.secondaryButton}
            disabled={page * 50 >= total || loading || saving}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </div>
      </article>
    </div>
  );
}
