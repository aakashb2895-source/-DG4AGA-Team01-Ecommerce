"use client";

import { useEffect, useState } from "react";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
} from "lucide-react";

const emptyForm = {
  label: "Home",
  first_name: "",
  last_name: "",
  phone: "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  county: "",
  postcode: "",
  country: "United Kingdom",
};

type AddressForm = typeof emptyForm;

type Address = AddressForm & {
  id: string;
  is_default: boolean;
};

const fields: {
  key: keyof AddressForm;
  label: string;
  required: boolean;
}[] = [
  { key: "label", label: "Address label", required: true },
  { key: "first_name", label: "First name", required: true },
  { key: "last_name", label: "Last name", required: true },
  { key: "phone", label: "Phone number", required: true },
  { key: "address_line_1", label: "Address line 1", required: true },
  { key: "address_line_2", label: "Address line 2", required: false },
  { key: "city", label: "City", required: true },
  { key: "county", label: "County", required: false },
  { key: "postcode", label: "Postcode", required: true },
  { key: "country", label: "Country", required: true },
];

export default function DeliveryAddresses() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<AddressForm>({ ...emptyForm });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAddresses() {
    const response = await fetch("/api/delivery-addresses", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load addresses.");
    }

    setAddresses(data.addresses ?? []);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function initialiseAddresses() {
      try {
        const response = await fetch("/api/delivery-addresses", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load addresses.");
        }

        if (!controller.signal.aborted) {
          setAddresses(data.addresses ?? []);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load addresses."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void initialiseAddresses();

    return () => controller.abort();
  }, []);

  function openNewForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function editAddress(address: Address) {
    const values = { ...emptyForm };

    for (const field of fields) {
      values[field.key] = address[field.key] ?? "";
    }

    setForm(values);
    setEditingId(address.id);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  }

  async function mutate(
    method: string,
    body?: object,
    id?: string
  ) {
    const url = id
      ? `/api/delivery-addresses?id=${encodeURIComponent(id)}`
      : "/api/delivery-addresses";

    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to update address.");
    }
  }

  async function saveAddress(event: React.FormEvent) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await mutate(
        editingId ? "PATCH" : "POST",
        editingId ? { ...form, id: editingId } : form
      );

      setMessage(
        editingId
          ? "Address updated successfully."
          : "Address added successfully."
      );

      closeForm();

      try {
        await loadAddresses();
      } catch {
        setError("Address saved, but the list could not be refreshed. Please reload the page.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save address."
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteAddress(id: string) {
    if (busy) return;

    if (!window.confirm("Are you sure you want to delete this address?")) {
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await mutate("DELETE", undefined, id);
      setAddresses((items) => items.filter((item) => item.id !== id));
      setMessage("Address deleted successfully.");

      if (editingId === id) closeForm();

      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete address."
      );
    } finally {
      setBusy(false);
    }
  }

  async function setDefault(id: string) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await mutate("PATCH", {
        id,
        action: "set_default",
      });

      setAddresses((items) =>
        items.map((item) => ({
          ...item,
          is_default: item.id === id,
        }))
      );

      setMessage("Default address updated successfully.");
      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update default address."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pw-address-panel">

      <div className="pw-address-heading">
        <MapPin size={30} />
        <div>
          <h1>Delivery Addresses</h1>
          <p>Manage your saved delivery addresses.</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="pw-address-error">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="pw-address-success">
          <CheckCircle2 size={18} />
          {message}
        </p>
      )}

      {loading ? (
        <p>Loading your addresses...</p>
      ) : (
        <div className="pw-address-grid">

          {addresses.map((address) => (
            <article
              key={address.id}
              className="pw-address-card"
            >
              <div className="pw-address-card-top">
                <h3>{address.label}</h3>

                {address.is_default && (
                  <span className="pw-address-default">
                    Default address
                  </span>
                )}
              </div>

              <div className="pw-address-details">
                <strong>
                  {address.first_name} {address.last_name}
                </strong>

                <p>{address.address_line_1}</p>

                {address.address_line_2 && (
                  <p>{address.address_line_2}</p>
                )}

                <p>{address.city}, {address.postcode}</p>

                {address.county && <p>{address.county}</p>}

                <p>{address.country}</p>
                <p>{address.phone}</p>
              </div>

              <div className="pw-address-actions">
                <button
                  disabled={busy}
                  onClick={() => editAddress(address)}
                >
                  <Pencil size={15} /> Edit
                </button>

                <button
                  disabled={busy}
                  className="pw-address-delete"
                  onClick={() => deleteAddress(address.id)}
                >
                  <Trash2 size={15} /> Delete
                </button>

                {!address.is_default && (
                  <button
                    disabled={busy}
                    onClick={() => setDefault(address.id)}
                  >
                    Set as default
                  </button>
                )}
              </div>
            </article>
          ))}

          {!showForm && (
            <button
              type="button"
              className="pw-address-add"
              disabled={busy}
              onClick={openNewForm}
            >
              <Plus size={32} />
              <strong>Add New Address</strong>
              <small>Save a delivery address</small>
            </button>
          )}

        </div>
      )}

      {showForm && (
        <form
          className="pw-address-form"
          onSubmit={saveAddress}
        >
          <h2>
            {editingId ? "Edit Address" : "Add New Address"}
          </h2>

          <div className="pw-address-form-grid">
            {fields.map((field) => (
              <label key={field.key}>
                <span>
                  {field.label}
                  {field.required && " *"}
                </span>

                <input
                  type={field.key === "phone" ? "tel" : "text"}
                  value={form[field.key]}
                  required={field.required}
                  maxLength={field.key === "phone" ? 25 : 200}
                  disabled={busy}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      [field.key]: event.target.value,
                    }))
                  }
                />
              </label>
            ))}
          </div>

          <div className="pw-address-form-actions">
            <button
              type="submit"
              className="pw-address-save"
              disabled={busy}
            >
              {busy ? "Saving..." : "Save Address"}
            </button>

            <button
              type="button"
              className="pw-address-cancel"
              disabled={busy}
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

    </div>
  );
}
