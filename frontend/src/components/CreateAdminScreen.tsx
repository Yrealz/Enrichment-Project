import React, { useState } from "react";
import { createAdmin } from "../services/authService";

export default function CreateAdminScreen() {

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (
      !fullName.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      setErrorMessage("Semua kolom wajib diisi.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage(
        "Kata sandi minimal 8 karakter."
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(
        "Konfirmasi kata sandi tidak sesuai."
      );
      return;
    }

    try {

      setIsSubmitting(true);

      const result = await createAdmin({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password
      });

      setSuccessMessage(
        result.message || "Akun Admin berhasil dibuat."
      );

      setFullName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");

    } catch (error: any) {

      const data = error.response?.data;

      setErrorMessage(
        data?.email?.[0] ||
        data?.detail ||
        "Gagal membuat akun Admin."
      );

    } finally {

      setIsSubmitting(false);

    }
  };

  return (
    <div className="max-w-xl mx-auto p-6">

      <h1 className="text-2xl font-bold mb-2">
        Tambah Admin
      </h1>

      <p className="text-gray-500 mb-6">
        Buat akun administrator baru untuk website SurveiKit.
      </p>

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >

        <div>
          <label className="block mb-1">
            Nama Lengkap
          </label>

          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border rounded-lg p-3"
          />
        </div>

        <div>
          <label className="block mb-1">
            Email
          </label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded-lg p-3"
          />
        </div>

        <div>
          <label className="block mb-1">
            Kata Sandi
          </label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded-lg p-3"
          />
        </div>

        <div>
          <label className="block mb-1">
            Ulangi Kata Sandi
          </label>

          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full border rounded-lg p-3"
          />
        </div>

        {errorMessage && (
          <p className="text-red-600 text-sm">
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p className="text-green-600 text-sm">
            {successMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-blue-600 text-white rounded-lg p-3 disabled:opacity-50"
        >
          {isSubmitting
            ? "Membuat akun..."
            : "Buat Akun Admin"}
        </button>

      </form>
    </div>
  );
}