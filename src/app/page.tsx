"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Shield,
  TrendingUp,
  ChevronRight,
} from "lucide-react";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Returns {
  ytd: number;
  "1yr": number;
  "3yr": number;
  "5yr": number;
  "10yr": number;
}

interface Fund {
  id: string;
  name: string;
  provider: string;
  fundCode: string;
  category: string;
  categoryLabel: string;
  riskLevel: number;
  riskLabel: string;
  mer: number;
  returns: Returns;
  objective: string;
  minInvestment: number;
  description: string;
  tags: string[];
}

interface ClientProfile {
  id: string;
  name: string;
  riskTolerance: "low" | "medium" | "high";
  timeHorizon: "short" | "medium" | "long";
  objective: "growth" | "income" | "balanced";
  recommendations?: Fund[];
  createdAt: Date;
}

// ─── Data loader ─────────────────────────────────────────────────────────────

async function loadFunds(): Promise<Fund[]> {
  const [fidelity, mackenzie, rbc] = await Promise.all([
    import("../../data/fidelity.json").then((m) => m.default.funds as Fund[]),
    import("../../data/mackenzie.json").then((m) => m.default.funds as Fund[]),
    import("../../data/rbc.json").then((m) => m.default.funds as Fund[]),
  ]);
  return [...fidelity, ...mackenzie, ...rbc];
}

// ─── Scoring algorithm ────────────────────────────────────────────────────────

function scoreFund(fund: Fund, profile: ClientProfile): number {
  let score = 0;

  // Risk fit (20%)
  const riskMap: Record<string, number> = { low: 1, medium: 2, high: 3 };
  const profileRisk = riskMap[profile.riskTolerance];
  const fundRisk = fund.riskLevel / 2;
  const riskDiff = Math.abs(profileRisk - fundRisk);
  score += (1 - riskDiff / 2) * 20;

  // Performance (40%)
  const avgReturn =
    (fund.returns["1yr"] + fund.returns["3yr"] + fund.returns["5yr"]) / 3;
  score += (Math.min(avgReturn, 15) / 15) * 40;

  // Fees – MER (20%)
  score += Math.max(0, (2.5 - fund.mer) / 2) * 20;

  // Objective fit (20%)
  if (fund.objective === profile.objective || fund.objective === "balanced") {
    score += 20;
  }

  return Math.round(score);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS = [
  "#4f8ef7", // blue
  "#34d399", // emerald
  "#a78bfa", // purple
  "#f59e0b", // amber
  "#f472b6", // pink
  "#38bdf8", // sky
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function labelRisk(r: ClientProfile["riskTolerance"]): string {
  return r === "low" ? "Faible risque" : r === "medium" ? "Risque modéré" : "Risque élevé";
}

function labelHorizon(h: ClientProfile["timeHorizon"]): string {
  return h === "short" ? "Court terme" : h === "medium" ? "Moyen terme" : "Long terme";
}

function labelObjective(o: ClientProfile["objective"]): string {
  return o === "growth" ? "Croissance" : o === "income" ? "Revenu" : "Équilibré";
}

// Dynamic year labels for performance metrics
function getYearLabel(period: "1yr" | "3yr" | "5yr" | "10yr"): string {
  const y = new Date().getFullYear();
  const prev = y - 1; // last completed year
  if (period === "1yr") return `${prev}`;
  if (period === "3yr") return `${prev - 2}–${String(prev).slice(2)}`;
  if (period === "5yr") return `${prev - 4}–${String(prev).slice(2)}`;
  return `${prev - 9}–${String(prev).slice(2)}`;
}

// Rank badge styling
function rankStyle(index: number): { bg: string; text: string; label: string } {
  if (index === 0) return { bg: "rgba(251,191,36,0.15)", text: "#fbbf24", label: "#1" };
  if (index === 1) return { bg: "rgba(148,163,184,0.15)", text: "#94a3b8", label: "#2" };
  if (index === 2) return { bg: "rgba(180,120,80,0.15)", text: "#b47850", label: "#3" };
  return { bg: "rgba(255,255,255,0.06)", text: "#8b9fc0", label: `#${index + 1}` };
}

// ─── Header ──────────────────────────────────────────────────────────────────

function Header({ onBack, showBack = false }: { onBack?: () => void; showBack?: boolean }) {
  return (
    <header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 60,
        zIndex: 50,
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(10,15,30,0.85)",
      }}
    >
      <div
        style={{
          maxWidth: 1024,
          margin: "0 auto",
          padding: "0 24px",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Left: back or spacer */}
        <div style={{ width: 120, display: "flex", alignItems: "center" }}>
          {showBack && onBack && (
            <button
              onClick={onBack}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: "#8b9fc0",
                fontSize: 14,
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px 0",
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#f0f4ff")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#8b9fc0")}
            >
              <ArrowLeft size={15} strokeWidth={2} />
              <span>Retour</span>
            </button>
          )}
        </div>

        {/* Center: Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2L3 7v10l9 5 9-5V7L12 2z"
              fill="#4f8ef7"
              fillOpacity="0.2"
              stroke="#4f8ef7"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M12 6l-5 2.8V15l5 2.8 5-2.8V8.8L12 6z"
              fill="#4f8ef7"
              fillOpacity="0.5"
            />
          </svg>
          <span
            style={{
              fontSize: 17,
              fontWeight: 700,
              color: "#f0f4ff",
              letterSpacing: "-0.3px",
            }}
          >
            Warren
          </span>
        </div>

        {/* Right: Demo badge */}
        <div style={{ width: 120, display: "flex", justifyContent: "flex-end" }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "#8b9fc0",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 100,
              padding: "3px 10px",
              letterSpacing: "0.3px",
            }}
          >
            DEMO
          </span>
        </div>
      </div>
    </header>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Home() {
  const [view, setView] = useState<"clients" | "form" | "results">("clients");
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [currentProfile, setCurrentProfile] = useState<ClientProfile | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    riskTolerance: "medium" as ClientProfile["riskTolerance"],
    timeHorizon: "medium" as ClientProfile["timeHorizon"],
    objective: "balanced" as ClientProfile["objective"],
  });

  // Load on mount
  useEffect(() => {
    const saved = localStorage.getItem("fundAdvisor_clients");
    if (saved) {
      try {
        setClients(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load clients:", e);
      }
    }
  }, []);

  // Persist on change
  useEffect(() => {
    localStorage.setItem("fundAdvisor_clients", JSON.stringify(clients));
  }, [clients]);

  const handleSubmit = async () => {
    if (!formData.name) return;
    setLoading(true);

    const allFunds = await loadFunds();

    const profile: ClientProfile = {
      id: currentProfile?.id ?? crypto.randomUUID(),
      ...formData,
      createdAt: currentProfile?.createdAt ?? new Date(),
    };

    const scored = allFunds
      .map((fund) => ({ fund, score: scoreFund(fund, profile) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((s) => s.fund);

    profile.recommendations = scored;
    setCurrentProfile(profile);

    setClients((prev) => {
      const existing = prev.find((c) => c.id === profile.id);
      if (existing) return prev.map((c) => (c.id === profile.id ? profile : c));
      return [...prev, profile];
    });

    setLoading(false);
    setView("results");
  };

  const handleDeleteClient = (id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
  };

  const handleEditClient = (client: ClientProfile) => {
    setFormData({
      name: client.name,
      riskTolerance: client.riskTolerance,
      timeHorizon: client.timeHorizon,
      objective: client.objective,
    });
    setCurrentProfile(client);
    setView("form");
  };

  const handleViewClient = (client: ClientProfile) => {
    setCurrentProfile(client);
    setView("results");
  };

  const openNewForm = () => {
    setFormData({ name: "", riskTolerance: "medium", timeHorizon: "medium", objective: "balanced" });
    setCurrentProfile(null);
    setView("form");
  };

  // ── Clients view ────────────────────────────────────────────────────────────
  if (view === "clients") {
    return (
      <div style={{ minHeight: "100vh", background: "#0a0f1e" }}>
        <Header />
        <main
          style={{
            maxWidth: 1024,
            margin: "0 auto",
            padding: "88px 24px 48px",
          }}
        >
          {/* Page header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              marginBottom: 32,
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: "#f0f4ff",
                  letterSpacing: "-0.5px",
                  marginBottom: 4,
                }}
              >
                Mes Clients{" "}
                <span style={{ fontSize: 18, fontWeight: 500, color: "#8b9fc0" }}>
                  ({clients.length}/3)
                </span>
              </h2>
              <p style={{ fontSize: 14, color: "#8b9fc0" }}>
                Gérez jusqu&apos;à 3 profils en mode démo
              </p>
            </div>

            <button
              onClick={openNewForm}
              disabled={clients.length >= 3}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "10px 20px",
                background: clients.length >= 3 ? "rgba(79,142,247,0.2)" : "#4f8ef7",
                color: clients.length >= 3 ? "#8b9fc0" : "#fff",
                border: "none",
                borderRadius: 100,
                fontSize: 14,
                fontWeight: 600,
                cursor: clients.length >= 3 ? "not-allowed" : "pointer",
                transition: "box-shadow 0.2s, transform 0.15s",
                boxShadow: clients.length >= 3 ? "none" : "0 4px 16px rgba(79,142,247,0.3)",
              }}
              onMouseEnter={(e) => {
                if (clients.length < 3) {
                  e.currentTarget.style.boxShadow = "0 6px 24px rgba(79,142,247,0.5)";
                  e.currentTarget.style.transform = "translateY(-1px)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow =
                  clients.length >= 3 ? "none" : "0 4px 16px rgba(79,142,247,0.3)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <Plus size={15} strokeWidth={2.5} />
              Nouveau client
            </button>
          </div>

          {/* Empty state */}
          {clients.length === 0 && (
            <div
              className="glass-card"
              style={{ padding: "72px 32px", textAlign: "center" }}
            >
              <svg
                width="64"
                height="64"
                viewBox="0 0 64 64"
                fill="none"
                style={{ margin: "0 auto 20px" }}
              >
                <circle cx="32" cy="32" r="32" fill="rgba(79,142,247,0.08)" />
                <circle cx="32" cy="24" r="9" stroke="#4f8ef7" strokeWidth="1.8" fill="none" />
                <path
                  d="M14 50c0-9.9 8.1-18 18-18s18 8.1 18 18"
                  stroke="#4f8ef7"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: "#f0f4ff",
                  marginBottom: 8,
                }}
              >
                Aucun client pour l&apos;instant
              </h3>
              <p style={{ fontSize: 14, color: "#8b9fc0", marginBottom: 28, maxWidth: 340, margin: "0 auto 28px" }}>
                Créez votre premier profil client pour obtenir des recommandations de fonds personnalisées.
              </p>
              <button
                onClick={openNewForm}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 24px",
                  background: "#4f8ef7",
                  color: "#fff",
                  border: "none",
                  borderRadius: 100,
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                  boxShadow: "0 4px 20px rgba(79,142,247,0.35)",
                }}
              >
                <Plus size={16} />
                Créer un client
              </button>
            </div>
          )}

          {/* Client grid */}
          {clients.length > 0 && (
            <div
              className="stagger"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: 20,
              }}
            >
              {clients.map((client) => {
                const color = getAvatarColor(client.name);
                const initials = getInitials(client.name);
                const topFund = client.recommendations?.[0];
                return (
                  <div
                    key={client.id}
                    className="glass-card animate-fadeInUp"
                    style={{
                      padding: "24px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 16,
                      transition: "background 0.2s, transform 0.15s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(255,255,255,0.07)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                    }}
                  >
                    {/* Top row: avatar + name + badges */}
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: `${color}22`,
                          border: `1px solid ${color}44`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 15,
                          fontWeight: 700,
                          color: color,
                          flexShrink: 0,
                        }}
                      >
                        {initials}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3
                          style={{
                            fontSize: 15,
                            fontWeight: 700,
                            color: "#f0f4ff",
                            marginBottom: 6,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {client.name}
                        </h3>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                          <Pill text={labelRisk(client.riskTolerance)} />
                          <Pill text={labelHorizon(client.timeHorizon)} />
                          <Pill text={labelObjective(client.objective)} accent />
                        </div>
                      </div>
                    </div>

                    {/* Mini stats */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 8,
                      }}
                    >
                      <StatBox
                        label="Top fund"
                        value={topFund ? topFund.name.split(" ").slice(0, 3).join(" ") + "…" : "—"}
                      />
                      <StatBox
                        label="MER moy."
                        value={
                          topFund && client.recommendations
                            ? (
                                client.recommendations.reduce((s, f) => s + f.mer, 0) /
                                client.recommendations.length
                              ).toFixed(2) + "%"
                            : "—"
                        }
                      />
                    </div>

                    {/* Actions */}
                    <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                      <button
                        onClick={() => handleViewClient(client)}
                        style={{
                          flex: 1,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          padding: "9px 14px",
                          background: "#4f8ef7",
                          color: "#fff",
                          border: "none",
                          borderRadius: 8,
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "opacity 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.85")}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                      >
                        <Eye size={14} />
                        Voir
                      </button>
                      <button
                        onClick={() => handleEditClient(client)}
                        style={{
                          padding: "9px 12px",
                          background: "rgba(255,255,255,0.06)",
                          color: "#8b9fc0",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 8,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          transition: "background 0.15s, color 0.15s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "rgba(255,255,255,0.1)";
                          e.currentTarget.style.color = "#f0f4ff";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                          e.currentTarget.style.color = "#8b9fc0";
                        }}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteClient(client.id)}
                        style={{
                          padding: "9px 12px",
                          background: "rgba(239,68,68,0.08)",
                          color: "#f87171",
                          border: "1px solid rgba(239,68,68,0.15)",
                          borderRadius: 8,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          transition: "background 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.16)")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.08)")}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Add card (dashed) */}
              {clients.length < 3 && (
                <button
                  onClick={openNewForm}
                  style={{
                    background: "transparent",
                    border: "1.5px dashed rgba(255,255,255,0.12)",
                    borderRadius: 16,
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    color: "#8b9fc0",
                    cursor: "pointer",
                    minHeight: 200,
                    transition: "border-color 0.2s, color 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "rgba(79,142,247,0.4)";
                    e.currentTarget.style.color = "#4f8ef7";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)";
                    e.currentTarget.style.color = "#8b9fc0";
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      border: "1.5px dashed currentColor",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Plus size={18} />
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>Ajouter un client</span>
                </button>
              )}
            </div>
          )}
        </main>
      </div>
    );
  }

  // ── Form view ───────────────────────────────────────────────────────────────
  if (view === "form") {
    return (
      <div style={{ minHeight: "100vh", background: "#0a0f1e" }}>
        <Header showBack onBack={() => setView("clients")} />
        <main
          style={{
            maxWidth: 560,
            margin: "0 auto",
            padding: "88px 24px 48px",
          }}
        >
          <div style={{ marginBottom: 28 }}>
            <h2
              style={{
                fontSize: 24,
                fontWeight: 700,
                color: "#f0f4ff",
                letterSpacing: "-0.4px",
                marginBottom: 4,
              }}
            >
              {currentProfile ? "Modifier le profil" : "Nouveau profil client"}
            </h2>
            <p style={{ fontSize: 14, color: "#8b9fc0" }}>
              Renseignez les informations pour générer des recommandations personnalisées.
            </p>
          </div>

          <div className="glass-card" style={{ padding: 28 }}>
            {/* Name input */}
            <div style={{ marginBottom: 24 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#8b9fc0",
                  marginBottom: 8,
                  letterSpacing: "0.3px",
                  textTransform: "uppercase",
                }}
              >
                Nom du client
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Marie Tremblay"
                className="input-dark"
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  fontSize: 15,
                }}
              />
            </div>

            {/* Risk tolerance */}
            <SegmentedField
              label="Tolérance au risque"
              options={[
                { value: "low", label: "Faible" },
                { value: "medium", label: "Modéré" },
                { value: "high", label: "Élevé" },
              ]}
              value={formData.riskTolerance}
              onChange={(v) =>
                setFormData({ ...formData, riskTolerance: v as ClientProfile["riskTolerance"] })
              }
            />

            {/* Time horizon */}
            <SegmentedField
              label="Horizon temporel"
              options={[
                { value: "short", label: "< 3 ans" },
                { value: "medium", label: "3–10 ans" },
                { value: "long", label: "10+ ans" },
              ]}
              value={formData.timeHorizon}
              onChange={(v) =>
                setFormData({ ...formData, timeHorizon: v as ClientProfile["timeHorizon"] })
              }
            />

            {/* Objective */}
            <SegmentedField
              label="Objectif"
              options={[
                { value: "growth", label: "Croissance" },
                { value: "income", label: "Revenu" },
                { value: "balanced", label: "Équilibré" },
              ]}
              value={formData.objective}
              onChange={(v) =>
                setFormData({ ...formData, objective: v as ClientProfile["objective"] })
              }
              last
            />

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={!formData.name || loading}
              className="btn-gradient"
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "14px 24px",
                color: "#fff",
                border: "none",
                borderRadius: 10,
                fontSize: 15,
                fontWeight: 600,
                cursor: !formData.name || loading ? "not-allowed" : "pointer",
                opacity: !formData.name || loading ? 0.5 : 1,
                marginTop: 8,
              }}
            >
              {loading ? (
                <>
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      border: "2px solid rgba(255,255,255,0.4)",
                      borderTopColor: "#fff",
                      borderRadius: "50%",
                      display: "inline-block",
                      animation: "spin 0.7s linear infinite",
                    }}
                  />
                  Calcul en cours…
                </>
              ) : (
                <>
                  Trouver les fonds
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </main>

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // ── Results view ────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#0a0f1e" }}>
      <Header showBack onBack={() => setView("clients")} />
      <main
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "88px 24px 64px",
        }}
      >
        {/* Client summary + PDF */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h2
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#f0f4ff",
                letterSpacing: "-0.4px",
                marginBottom: 2,
              }}
            >
              Recommandations
            </h2>
            <p style={{ fontSize: 14, color: "#8b9fc0" }}>pour {currentProfile?.name}</p>
          </div>
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "9px 16px",
              background: "rgba(255,255,255,0.06)",
              color: "#8b9fc0",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              transition: "background 0.15s, color 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.1)";
              e.currentTarget.style.color = "#f0f4ff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.06)";
              e.currentTarget.style.color = "#8b9fc0";
            }}
          >
            <Download size={14} />
            Exporter PDF
          </button>
        </div>

        {/* Profile card */}
        <div
          className="glass-card"
          style={{ padding: "16px 20px", marginBottom: 28, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}
        >
          <span style={{ fontSize: 13, color: "#8b9fc0", marginRight: 4 }}>Profil:</span>
          <ProfileBadge icon={<Shield size={12} />} text={labelRisk(currentProfile?.riskTolerance ?? "medium")} />
          <ProfileBadge icon={<TrendingUp size={12} />} text={labelHorizon(currentProfile?.timeHorizon ?? "medium")} />
          <ProfileBadge icon={<ChevronRight size={12} />} text={labelObjective(currentProfile?.objective ?? "balanced")} accent />
        </div>

        {/* Fund cards */}
        <div className="stagger" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {currentProfile?.recommendations?.map((fund, index) => {
            const rank = rankStyle(index);
            const yr1 = getYearLabel("1yr");
            const yr3 = getYearLabel("3yr");
            const yr5 = getYearLabel("5yr");
            return (
              <div
                key={fund.id}
                className="glass-card animate-fadeInUp"
                style={{ padding: "24px" }}
              >
                {/* Fund header */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: 16,
                    gap: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14, flex: 1 }}>
                    {/* Rank badge */}
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: rank.bg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 13,
                        fontWeight: 800,
                        color: rank.text,
                        flexShrink: 0,
                      }}
                    >
                      {rank.label}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          color: "#f0f4ff",
                          marginBottom: 5,
                          lineHeight: 1.3,
                        }}
                      >
                        {fund.name}
                      </h3>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#8b9fc0",
                            background: "rgba(255,255,255,0.06)",
                            border: "1px solid rgba(255,255,255,0.08)",
                            borderRadius: 6,
                            padding: "2px 7px",
                            letterSpacing: "0.4px",
                          }}
                        >
                          {fund.provider.toUpperCase()}
                        </span>
                        <span style={{ fontSize: 12, color: "#8b9fc0" }}>{fund.fundCode}</span>
                        <span style={{ fontSize: 12, color: "#8b9fc0" }}>•</span>
                        <span style={{ fontSize: 12, color: "#8b9fc0" }}>{fund.categoryLabel}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Performance metrics */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: 8,
                    marginBottom: 16,
                  }}
                >
                  <PerfMetric period={yr1} value={fund.returns["1yr"]} />
                  <PerfMetric period={yr3} value={fund.returns["3yr"]} suffix="/an" />
                  <PerfMetric period={yr5} value={fund.returns["5yr"]} suffix="/an" />
                </div>

                {/* Pills row */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
                  <MetaPill label="MER" value={`${fund.mer}%`} />
                  <MetaPill label="Risque" value={fund.riskLabel} />
                  <MetaPill label="Min." value={`$${fund.minInvestment.toLocaleString()}`} />
                </div>

                {/* Description */}
                <p
                  style={{
                    fontSize: 13,
                    color: "#8b9fc0",
                    lineHeight: 1.6,
                    marginBottom: fund.tags.length > 0 ? 14 : 0,
                  }}
                >
                  {fund.description}
                </p>

                {/* Tags */}
                {fund.tags.length > 0 && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {fund.tags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          fontSize: 11,
                          color: "#8b9fc0",
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.07)",
                          borderRadius: 6,
                          padding: "2px 8px",
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Pill({ text, accent = false }: { text: string; accent?: boolean }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        color: accent ? "#4f8ef7" : "#8b9fc0",
        background: accent ? "rgba(79,142,247,0.12)" : "rgba(255,255,255,0.06)",
        border: `1px solid ${accent ? "rgba(79,142,247,0.2)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 100,
        padding: "3px 9px",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </span>
  );
}

function ProfileBadge({ icon, text, accent = false }: { icon: React.ReactNode; text: string; accent?: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        fontSize: 12,
        fontWeight: 600,
        color: accent ? "#4f8ef7" : "#8b9fc0",
        background: accent ? "rgba(79,142,247,0.1)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${accent ? "rgba(79,142,247,0.2)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 100,
        padding: "4px 11px",
      }}
    >
      {icon}
      {text}
    </span>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 8,
        padding: "10px 12px",
      }}
    >
      <div style={{ fontSize: 10, fontWeight: 600, color: "#8b9fc0", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 3 }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: "#f0f4ff",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {value}
      </div>
    </div>
  );
}

function SegmentedField({
  label,
  options,
  value,
  onChange,
  last = false,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  last?: boolean;
}) {
  return (
    <div style={{ marginBottom: last ? 28 : 22 }}>
      <label
        style={{
          display: "block",
          fontSize: 13,
          fontWeight: 600,
          color: "#8b9fc0",
          marginBottom: 8,
          letterSpacing: "0.3px",
          textTransform: "uppercase",
        }}
      >
        {label}
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        {options.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => onChange(opt.value)}
              style={{
                flex: 1,
                padding: "10px 12px",
                background: selected ? "#4f8ef7" : "rgba(255,255,255,0.05)",
                color: selected ? "#fff" : "#8b9fc0",
                border: selected
                  ? "1px solid rgba(79,142,247,0.6)"
                  : "1px solid rgba(255,255,255,0.08)",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: selected ? 700 : 500,
                cursor: "pointer",
                transition: "all 0.15s",
                boxShadow: selected ? "0 4px 12px rgba(79,142,247,0.25)" : "none",
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PerfMetric({
  period,
  value,
  suffix = "",
}: {
  period: string;
  value: number;
  suffix?: string;
}) {
  const positive = value >= 0;
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 8,
        padding: "10px 12px",
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          color: "#8b9fc0",
          textTransform: "uppercase",
          letterSpacing: "0.4px",
          marginBottom: 4,
        }}
      >
        {period}
      </div>
      <div
        style={{
          fontSize: 16,
          fontWeight: 800,
          color: positive ? "#34d399" : "#f87171",
          letterSpacing: "-0.3px",
        }}
      >
        {positive ? "+" : ""}
        {value}%{suffix}
      </div>
    </div>
  );
}

function MetaPill({ label, value }: { label: string; value: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: 12,
        color: "#8b9fc0",
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 6,
        padding: "3px 9px",
      }}
    >
      <span style={{ color: "#8b9fc0", fontWeight: 500 }}>{label}:</span>
      <span style={{ color: "#f0f4ff", fontWeight: 700 }}>{value}</span>
    </span>
  );
}
