import { useEffect, useState, type FormEvent } from "react";
import FormField from "../components/FormField.tsx";
import LeadUsage from "../components/LeadUsage.tsx";
import Loader from "../components/Loader.tsx";
import StatusMessage from "../components/StatusMessage.tsx";
import { useAuth } from "../hooks/useAuth.ts";
import { usePageTitle } from "../hooks/usePageTitle.ts";
import { ApiError } from "../services/apiClient.ts";
import type { Role } from "../services/auth.service.ts";
import { createUser, getUsers, setUserActive, type AdminUser } from "../services/users.service.ts";
import { emailPattern, passwordPattern } from "../utils/regex.ts";

// Pantalla de administración: crear vendedores y activar o desactivar usuarios (solo admin)
export default function UsersPage() {
  usePageTitle("Usuarios");

  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [maxActiveLeads, setMaxActiveLeads] = useState(20);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Formulario de alta
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("sales");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formMessage, setFormMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Carga la lista de usuarios al abrir la pantalla
  useEffect(() => {
    async function loadUsers() {
      try {
        const data = await getUsers();
        setUsers(data.users);
        setMaxActiveLeads(data.maxActiveLeads);
      } catch (error) {
        setLoadError((error as Error).message);
      } finally {
        setLoading(false);
      }
    }
    void loadUsers();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage(null);

    // Las mismas reglas que comprueba el backend
    const newErrors: Record<string, string> = {};
    if (!emailPattern.test(email.trim())) newErrors.email = "El email no tiene un formato válido.";
    if (!passwordPattern.test(password)) {
      newErrors.password = "Mínimo 12 caracteres, con al menos una letra y un número.";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    try {
      const created = await createUser(email.trim(), password, role);
      setUsers((current) => [{ ...created, activeLeads: 0 }, ...current]);
      setEmail("");
      setPassword("");
      setRole("sales");
      setFormMessage({ type: "ok", text: `Usuario ${created.email} creado.` });
    } catch (error) {
      // Si el servidor señala campos concretos, los mostramos junto a cada campo
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        setErrors(error.fieldErrors);
      } else {
        setFormMessage({ type: "error", text: (error as Error).message });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(target: AdminUser) {
    try {
      const updated = await setUserActive(target.id, !target.isActive);
      // La respuesta no trae activeLeads: conservamos el que ya teníamos
      setUsers((current) => current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
    } catch (error) {
      setFormMessage({ type: "error", text: (error as Error).message });
    }
  }

  return (
    <section className="page">
      <h1>Usuarios</h1>

      <form className="card users-form" onSubmit={(event) => void handleCreate(event)} noValidate>
        <h2>Nuevo usuario</h2>
        <FormField
          id="new-email"
          label="Email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <FormField
          id="new-password"
          label="Contraseña inicial"
          type="password"
          autoComplete="new-password"
          hint="Mínimo 12 caracteres, con letras y números. Entrégala por un canal privado."
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <div className="field">
          <label htmlFor="new-role">Rol</label>
          <select id="new-role" value={role} onChange={(event) => setRole(event.target.value as Role)}>
            <option value="sales">Vendedor</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
        {formMessage && (
          <StatusMessage type={formMessage.type === "ok" ? "ok" : "error"}>{formMessage.text}</StatusMessage>
        )}
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? "Creando…" : "Crear usuario"}
        </button>
      </form>

      {loading && <Loader text="Cargando usuarios…" />}
      {loadError && <StatusMessage type="error">{loadError}</StatusMessage>}
      {!loading && !loadError && users.length === 0 && (
        <StatusMessage type="empty">Todavía no hay usuarios.</StatusMessage>
      )}

      {users.length > 0 && (
        <ul className="users-list">
          {users.map((item) => (
            <li key={item.id} className="card users-list__item">
              <div className="users-list__info">
                <p className="users-list__email">{item.email}</p>
                <p className="users-list__meta">
                  {item.role === "admin" ? "Administrador" : "Vendedor"} ·{" "}
                  <span className={item.isActive ? "badge badge--ok" : "badge badge--off"}>
                    {item.isActive ? "Activo" : "Desactivado"}
                  </span>
                </p>
                {item.role === "sales" && (
                  <LeadUsage active={item.activeLeads ?? 0} max={maxActiveLeads} />
                )}
              </div>
              {/* Nadie puede desactivarse a sí mismo */}
              {item.id !== currentUser?.id && (
                <button type="button" className="btn btn--ghost" onClick={() => void handleToggle(item)}>
                  {item.isActive ? "Desactivar" : "Activar"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
